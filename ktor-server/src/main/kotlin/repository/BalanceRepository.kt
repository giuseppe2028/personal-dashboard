package repository

import data.BalanceTable
import data.CashFlowTable
import dto.BalanceCategorySummaryDto
import dto.BalanceDto
import dto.BalanceSummaryDto
import dto.BalanceTrendPointDto
import dto.UpsertBalanceDto
import dto.toDto
import entity.BalanceEntity
import enums.CategoriaContoEnum
import enums.ContoEnum
import kotlinx.datetime.LocalDate
import org.jetbrains.exposed.v1.core.Expression
import org.jetbrains.exposed.v1.core.Op
import org.jetbrains.exposed.v1.core.SortOrder
import org.jetbrains.exposed.v1.core.and
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.lessEq
import org.jetbrains.exposed.v1.jdbc.deleteWhere
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import kotlin.math.round

class BalanceRepository {

    companion object {
        const val AUTO_CSV_NOTE_PREFIX = "Auto CSV"
    }

    fun findAll(
        annoParam: Int? = null,
        meseParam: Int? = null,
        contoParam: ContoEnum? = null,
        categoriaParam: CategoriaContoEnum? = null,
        sortBy: String? = null,
        sortDir: String? = null
    ): List<BalanceDto> = transaction {
        var predicate: Op<Boolean> = Op.TRUE
        annoParam?.let { predicate = predicate and (BalanceTable.anno eq it) }
        meseParam?.let { predicate = predicate and (BalanceTable.mese eq it) }
        contoParam?.let { predicate = predicate and (BalanceTable.conto eq it) }
        categoriaParam?.let { predicate = predicate and (BalanceTable.categoria eq it) }

        val sortColumn: Expression<*> = when (sortBy?.lowercase()) {
            "data"      -> BalanceTable.data
            "categoria" -> BalanceTable.categoria
            "conto"     -> BalanceTable.conto
            "saldo"     -> BalanceTable.saldo
            "anno"      -> BalanceTable.anno
            "mese"      -> BalanceTable.mese
            else        -> BalanceTable.data
        }
        val order = if (sortDir.equals("asc", ignoreCase = true)) SortOrder.ASC else SortOrder.DESC

        val rows = BalanceTable.selectAll()
            .where { predicate }
            .orderBy(sortColumn to order, BalanceTable.id to order)

        BalanceEntity.wrapRows(rows).map { it.toDto() }
    }

    fun findById(id: Int): BalanceDto? = transaction {
        BalanceEntity.findById(id)?.toDto()
    }

    /**
     * Inserisce o aggiorna lo snapshot mensile per la coppia (conto, categoria, anno, mese).
     *
     * Se [preserveManualOverride] è true (es. durante import automatico da CSV),
     * un record già modificato manualmente dall'utente non viene sovrascritto.
     */
    fun upsert(dto: UpsertBalanceDto, preserveManualOverride: Boolean = false): BalanceDto? = transaction {
        val anno = dto.data.year
        val mese = dto.data.monthNumber

        val existing = BalanceEntity.find {
            (BalanceTable.conto eq dto.conto) and
                (BalanceTable.categoria eq dto.categoria) and
                (BalanceTable.anno eq anno) and
                (BalanceTable.mese eq mese)
        }.firstOrNull()

        if (existing != null) {
            val isAutoRecord = existing.note?.startsWith(AUTO_CSV_NOTE_PREFIX) == true
            if (preserveManualOverride && !isAutoRecord) {
                return@transaction null
            }
            existing.data = dto.data
            existing.saldo = round2(dto.saldo)
            existing.note = dto.note?.trim()?.take(128)
            return@transaction existing.toDto()
        }

        val created = BalanceEntity.new {
            data = dto.data
            categoria = dto.categoria
            conto = dto.conto
            saldo = round2(dto.saldo)
            note = dto.note?.trim()?.take(128)
            this.anno = anno
            this.mese = mese
        }
        created.toDto()
    }

    fun update(id: Int, dto: UpsertBalanceDto): BalanceDto? = transaction {
        val existing = BalanceEntity.findById(id) ?: return@transaction null
        existing.data = dto.data
        existing.categoria = dto.categoria
        existing.conto = dto.conto
        existing.saldo = round2(dto.saldo)
        existing.note = dto.note?.trim()?.take(128)
        existing.anno = dto.data.year
        existing.mese = dto.data.monthNumber
        existing.toDto()
    }

    fun delete(id: Int): Boolean = transaction {
        val deleted = BalanceTable.deleteWhere { BalanceTable.id eq id }
        deleted > 0
    }

    /**
     * Calcola il saldo progressivo di un conto sommando tutti i movimenti in CashFlowTable
     * (opzionalmente fino ad una data specifica).
     */
    fun calculateFromCashFlow(conto: ContoEnum, upToDate: LocalDate? = null): Double = transaction {
        var predicate: Op<Boolean> = CashFlowTable.conto eq conto
        upToDate?.let { predicate = predicate and (CashFlowTable.data lessEq it) }

        val sum = CashFlowTable.selectAll()
            .where { predicate }
            .sumOf { it[CashFlowTable.importo] }

        round2(sum)
    }

    /**
     * Restituisce il riepilogo del patrimonio:
     * - totale attuale (somma degli ultimi saldi noti per ciascuna coppia conto + categoria)
     * - composizione per categoria (LIQUIDITA, CONTO_TITOLI, OBBLIGAZIONI, CONTO_DEPOSITO, ALTRO)
     * - trend storico mensile con carry-forward dell'ultimo saldo noto per ogni conto/categoria
     */
    fun getSummary(annoFilter: Int? = null): BalanceSummaryDto = transaction {
        val allBalances = BalanceEntity.all()
            .map { it.toDto() }
            .sortedWith(
                compareBy<BalanceDto> { it.anno }
                    .thenBy { it.mese }
                    .thenBy { it.data }
                    .thenBy { it.id }
            )

        if (allBalances.isEmpty()) {
            return@transaction BalanceSummaryDto(
                totalePatrimonio = 0.0,
                perCategoria = emptyList(),
                ultimiSaldiPerConto = emptyList(),
                trend = emptyList()
            )
        }

        // Tutti i mesi presenti nei dati (ordinati cronologicamente)
        val allMonths = allBalances
            .map { it.anno to it.mese }
            .distinct()
            .sortedWith(compareBy<Pair<Int, Int>> { it.first }.thenBy { it.second })

        // Costruisce il trend mensile con carry-forward per ogni coppia (conto, categoria)
        val latestByAccountSlot = mutableMapOf<Pair<ContoEnum, CategoriaContoEnum>, BalanceDto>()
        val trendAll = mutableListOf<BalanceTrendPointDto>()

        val balancesByMonth = allBalances.groupBy { it.anno to it.mese }

        for (month in allMonths) {
            balancesByMonth[month].orEmpty().forEach { entry ->
                latestByAccountSlot[entry.conto to entry.categoria] = entry
            }

            val byCat = latestByAccountSlot.values
                .groupBy { it.categoria }
                .mapValues { (_, list) -> round2(list.sumOf { it.saldo }) }

            val total = round2(latestByAccountSlot.values.sumOf { it.saldo })
            trendAll.add(
                BalanceTrendPointDto(
                    anno = month.first,
                    mese = month.second,
                    totale = total,
                    perCategoria = byCat
                )
            )
        }

        // Se richiesto un anno specifico, filtra il trend e calcola i saldi fino a fine quell'anno
        val relevantBalances = if (annoFilter != null) {
            allBalances.filter { it.anno <= annoFilter }
        } else {
            allBalances
        }

        val latestCurrent = relevantBalances
            .groupBy { it.conto to it.categoria }
            .values
            .map { it.last() }
            .sortedWith(compareBy<BalanceDto> { it.conto.name }.thenBy { it.categoria.name })

        val perCategoria = latestCurrent
            .groupBy { it.categoria }
            .map { (cat, list) ->
                BalanceCategorySummaryDto(
                    categoria = cat,
                    totale = round2(list.sumOf { it.saldo })
                )
            }
            .sortedByDescending { it.totale }

        val totalePatrimonio = round2(latestCurrent.sumOf { it.saldo })
        val filteredTrend = if (annoFilter != null) {
            trendAll.filter { it.anno == annoFilter }
        } else {
            trendAll
        }

        BalanceSummaryDto(
            totalePatrimonio = totalePatrimonio,
            perCategoria = perCategoria,
            ultimiSaldiPerConto = latestCurrent,
            trend = filteredTrend
        )
    }

    private fun round2(value: Double): Double = round(value * 100.0) / 100.0
}
