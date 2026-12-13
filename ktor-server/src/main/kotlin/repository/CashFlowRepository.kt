package repository

import data.CashFlowTable
import dto.CashFlowDto
import dto.CashFlowSummaryDto
import dto.CategoryTotalDto
import dto.CreateCashFlowDto
import dto.MonthlyCashFlowDto
import dto.PagedResponse
import dto.UpdateCashFlowDto
import dto.toDto
import entity.CashFlowEntity
import enums.CategoriaSpesaEnum
import enums.ContoEnum
import enums.TipoMovimentoEnum
import kotlinx.datetime.LocalDate
import org.jetbrains.exposed.v1.core.Expression
import org.jetbrains.exposed.v1.core.Op
import org.jetbrains.exposed.v1.core.SortOrder
import org.jetbrains.exposed.v1.core.and
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.inList
import org.jetbrains.exposed.v1.core.like
import org.jetbrains.exposed.v1.core.lowerCase
import org.jetbrains.exposed.v1.core.neq
import org.jetbrains.exposed.v1.core.or
import org.jetbrains.exposed.v1.jdbc.deleteWhere
import org.jetbrains.exposed.v1.jdbc.insert
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import kotlin.math.abs
import kotlin.math.round

data class CashFlowInsertRow(
    val data: LocalDate,
    val conto: ContoEnum,
    val esercente: String,
    val importo: Double,
    val importoAssoluto: Double,
    val categoriaOriginale: CategoriaSpesaEnum,
    val macroCategoria: CategoriaSpesaEnum,
    val note: String?,
    val tipo: TipoMovimentoEnum,
    val anno: Int,
    val mese: Int,
    val externalHash: String? = null
)

class CashFlowRepository {

    fun searchCashFlow(
        page: Int,
        size: Int,
        contoParam: ContoEnum? = null,
        tipoParam: TipoMovimentoEnum? = null,
        annoParam: Int? = null,
        meseParam: Int? = null,
        categoriaParam: CategoriaSpesaEnum? = null,
        searchQuery: String? = null,
        sortBy: String? = null,
        sortDir: String? = null
    ): PagedResponse<CashFlowDto> = transaction {
        val safePage = page.coerceAtLeast(1)
        val safeSize = size.coerceIn(1, 500)

        val predicate = buildPredicate(
            contoParam = contoParam,
            tipoParam = tipoParam,
            annoParam = annoParam,
            meseParam = meseParam,
            categoriaParam = categoriaParam,
            searchQuery = searchQuery
        )

        val totalElements = CashFlowTable.selectAll()
            .where { predicate }
            .count()

        val sortColumn: Expression<*> = when (sortBy?.lowercase()) {
            "data"                -> CashFlowTable.data
            "conto"               -> CashFlowTable.conto
            "esercente"           -> CashFlowTable.esercente
            "importo"             -> CashFlowTable.importo
            "importoassoluto",
            "importo_assoluto"    -> CashFlowTable.importoAssoluto
            "categoria",
            "macrocategoria",
            "macro_categoria"     -> CashFlowTable.macroCategoria
            "tipo"                -> CashFlowTable.tipo
            "anno"                -> CashFlowTable.anno
            "mese"                -> CashFlowTable.mese
            else                  -> CashFlowTable.data
        }
        val order = if (sortDir.equals("asc", ignoreCase = true)) SortOrder.ASC else SortOrder.DESC

        val offset = ((safePage - 1) * safeSize).toLong()
        val rows = CashFlowTable.selectAll()
            .where { predicate }
            .orderBy(sortColumn to order, CashFlowTable.id to order)
            .limit(safeSize)
            .offset(offset)

        val items = CashFlowEntity.wrapRows(rows).map { it.toDto() }

        PagedResponse(
            data = items,
            totalElements = totalElements,
            page = safePage,
            size = safeSize
        )
    }

    fun findAllFiltered(
        contoParam: ContoEnum? = null,
        tipoParam: TipoMovimentoEnum? = null,
        annoParam: Int? = null,
        meseParam: Int? = null,
        categoriaParam: CategoriaSpesaEnum? = null,
        searchQuery: String? = null,
        sortBy: String? = null,
        sortDir: String? = null,
        maxRows: Int = 50_000
    ): List<CashFlowDto> = transaction {
        val predicate = buildPredicate(
            contoParam = contoParam,
            tipoParam = tipoParam,
            annoParam = annoParam,
            meseParam = meseParam,
            categoriaParam = categoriaParam,
            searchQuery = searchQuery
        )

        val sortColumn: Expression<*> = when (sortBy?.lowercase()) {
            "data"                -> CashFlowTable.data
            "conto"               -> CashFlowTable.conto
            "esercente"           -> CashFlowTable.esercente
            "importo"             -> CashFlowTable.importo
            "importoassoluto",
            "importo_assoluto"    -> CashFlowTable.importoAssoluto
            "categoria",
            "macrocategoria",
            "macro_categoria"     -> CashFlowTable.macroCategoria
            "tipo"                -> CashFlowTable.tipo
            "anno"                -> CashFlowTable.anno
            "mese"                -> CashFlowTable.mese
            else                  -> CashFlowTable.data
        }
        val order = if (sortDir.equals("asc", ignoreCase = true)) SortOrder.ASC else SortOrder.DESC

        val rows = CashFlowTable.selectAll()
            .where { predicate }
            .orderBy(sortColumn to order, CashFlowTable.id to order)
            .limit(maxRows)

        CashFlowEntity.wrapRows(rows).map { it.toDto() }
    }

    fun insertManual(dto: CreateCashFlowDto): CashFlowDto = transaction {
        val macro = dto.macroCategoria ?: dto.categoriaOriginale
        val entity = CashFlowEntity.new {
            data = dto.data
            conto = dto.conto
            esercente = dto.esercente.trim().take(128)
            importo = dto.importo
            importoAssoluto = abs(dto.importo)
            categoriaOriginale = dto.categoriaOriginale
            macroCategoria = macro
            note = dto.note?.trim()?.take(128)
            tipo = dto.tipo
            anno = dto.data.year
            mese = dto.data.monthNumber
            externalHash = null
        }
        entity.toDto()
    }

    fun update(id: Int, dto: UpdateCashFlowDto): CashFlowDto? = transaction {
        val existing = CashFlowEntity.findById(id) ?: return@transaction null
        dto.data?.let {
            existing.data = it
            existing.anno = it.year
            existing.mese = it.monthNumber
        }
        dto.conto?.let { existing.conto = it }
        dto.esercente?.let { existing.esercente = it.trim().take(128) }
        dto.importo?.let {
            existing.importo = it
            existing.importoAssoluto = abs(it)
        }
        dto.categoriaOriginale?.let { existing.categoriaOriginale = it }
        dto.macroCategoria?.let {
            existing.macroCategoria = it
            if (dto.categoriaOriginale == null) {
                existing.categoriaOriginale = it
            }
        }
        if (dto.note != null) {
            existing.note = dto.note.trim().takeIf { it.isNotEmpty() }?.take(128)
        }
        dto.tipo?.let { existing.tipo = it }
        existing.toDto()
    }

    fun delete(id: Int): Boolean = transaction {
        val deleted = CashFlowTable.deleteWhere { CashFlowTable.id eq id }
        deleted > 0
    }

    fun findExistingHashes(hashes: Collection<String>): Set<String> = transaction {
        if (hashes.isEmpty()) return@transaction emptySet()
        CashFlowTable.selectAll()
            .where { CashFlowTable.externalHash inList hashes }
            .mapNotNull { it[CashFlowTable.externalHash] }
            .toSet()
    }

    /**
     * Recupera le categorie già note nel DB per esercenti già visti in import precedenti,
     * escludendo ALTRO così che eventuali fallback precedenti vengano riclassificati.
     */
    fun findKnownCategories(merchants: Collection<String>): Map<String, CategoriaSpesaEnum> = transaction {
        if (merchants.isEmpty()) return@transaction emptyMap()
        val truncated = merchants.map { it.take(128) }.distinct()
        val result = mutableMapOf<String, CategoriaSpesaEnum>()

        CashFlowTable.selectAll()
            .where {
                (CashFlowTable.esercente inList truncated) and
                    (CashFlowTable.macroCategoria neq CategoriaSpesaEnum.ALTRO)
            }
            .orderBy(CashFlowTable.id to SortOrder.DESC)
            .forEach { row ->
                val merchant = row[CashFlowTable.esercente]
                result.putIfAbsent(merchant, row[CashFlowTable.macroCategoria])
            }

        result
    }

    fun insertBatch(rows: List<CashFlowInsertRow>) = transaction {
        rows.forEach { item ->
            CashFlowTable.insert { row ->
                row[CashFlowTable.data] = item.data
                row[CashFlowTable.conto] = item.conto
                row[CashFlowTable.esercente] = item.esercente.take(128)
                row[CashFlowTable.importo] = item.importo
                row[CashFlowTable.importoAssoluto] = item.importoAssoluto
                row[CashFlowTable.categoriaOriginale] = item.categoriaOriginale
                row[CashFlowTable.macroCategoria] = item.macroCategoria
                row[CashFlowTable.note] = item.note?.take(128)
                row[CashFlowTable.tipo] = item.tipo
                row[CashFlowTable.anno] = item.anno
                row[CashFlowTable.mese] = item.mese
                row[CashFlowTable.externalHash] = item.externalHash
            }
        }
    }

    fun getSummary(
        annoParam: Int? = null,
        meseParam: Int? = null,
        contoParam: ContoEnum? = null,
        categoriaParam: CategoriaSpesaEnum? = null,
        tipoParam: TipoMovimentoEnum? = null
    ): CashFlowSummaryDto = transaction {
        val predicate = buildPredicate(
            contoParam = contoParam,
            tipoParam = tipoParam,
            annoParam = annoParam,
            meseParam = meseParam,
            categoriaParam = categoriaParam,
            searchQuery = null
        )

        val rows = CashFlowTable.selectAll()
            .where { predicate }
            .toList()

        var totaleEntrate = 0.0
        var totaleUscite = 0.0
        var totaleTrasferimenti = 0.0

        val categoryTotals = mutableMapOf<CategoriaSpesaEnum, Pair<Double, Long>>()
        data class MonthAcc(var entrate: Double = 0.0, var uscite: Double = 0.0, var trasferimenti: Double = 0.0)
        val monthTotals = mutableMapOf<Pair<Int, Int>, MonthAcc>()

        rows.forEach { row ->
            val tipo = row[CashFlowTable.tipo]
            val absAmount = row[CashFlowTable.importoAssoluto]
            val categoria = row[CashFlowTable.macroCategoria]
            val anno = row[CashFlowTable.anno]
            val mese = row[CashFlowTable.mese]

            val acc = monthTotals.getOrPut(anno to mese) { MonthAcc() }
            when (tipo) {
                TipoMovimentoEnum.ENTRATA -> {
                    totaleEntrate += absAmount
                    acc.entrate += absAmount
                }
                TipoMovimentoEnum.USCITA -> {
                    totaleUscite += absAmount
                    acc.uscite += absAmount
                }
                TipoMovimentoEnum.TRASFERIMENTO -> {
                    totaleTrasferimenti += absAmount
                    acc.trasferimenti += absAmount
                }
            }

            val current = categoryTotals[categoria] ?: (0.0 to 0L)
            categoryTotals[categoria] = (current.first + absAmount) to (current.second + 1L)
        }

        val perCategoria = categoryTotals.entries
            .map { (cat, pair) ->
                CategoryTotalDto(
                    categoria = cat,
                    totale = round2(pair.first),
                    count = pair.second
                )
            }
            .sortedByDescending { it.totale }

        val perMese = monthTotals.entries
            .sortedWith(compareBy<Map.Entry<Pair<Int, Int>, MonthAcc>> { it.key.first }.thenBy { it.key.second })
            .map { (key, acc) ->
                MonthlyCashFlowDto(
                    anno = key.first,
                    mese = key.second,
                    entrate = round2(acc.entrate),
                    uscite = round2(acc.uscite),
                    trasferimenti = round2(acc.trasferimenti),
                    netto = round2(acc.entrate - acc.uscite)
                )
            }

        CashFlowSummaryDto(
            totaleEntrate = round2(totaleEntrate),
            totaleUscite = round2(totaleUscite),
            totaleTrasferimenti = round2(totaleTrasferimenti),
            saldoNetto = round2(totaleEntrate - totaleUscite),
            count = rows.size.toLong(),
            perCategoria = perCategoria,
            perMese = perMese
        )
    }

    private fun buildPredicate(
        contoParam: ContoEnum?,
        tipoParam: TipoMovimentoEnum?,
        annoParam: Int?,
        meseParam: Int?,
        categoriaParam: CategoriaSpesaEnum?,
        searchQuery: String?
    ): Op<Boolean> {
        var predicate: Op<Boolean> = Op.TRUE

        contoParam?.let { predicate = predicate and (CashFlowTable.conto eq it) }
        tipoParam?.let { predicate = predicate and (CashFlowTable.tipo eq it) }
        annoParam?.let { predicate = predicate and (CashFlowTable.anno eq it) }
        meseParam?.let { predicate = predicate and (CashFlowTable.mese eq it) }
        categoriaParam?.let { cat ->
            predicate = predicate and (
                (CashFlowTable.macroCategoria eq cat) or
                    (CashFlowTable.categoriaOriginale eq cat)
                )
        }

        searchQuery?.takeIf { it.isNotBlank() }?.let { searchStr ->
            val pattern = "%${searchStr.trim().lowercase()}%"
            val searchPredicate =
                (CashFlowTable.esercente.lowerCase() like pattern) or
                    (CashFlowTable.note.lowerCase() like pattern)
            predicate = predicate and searchPredicate
        }

        return predicate
    }

    private fun round2(value: Double): Double = round(value * 100.0) / 100.0
}
