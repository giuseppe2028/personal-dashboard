package service

import Exception.ValidationException
import dto.CashFlowDto
import dto.CashFlowSummaryDto
import dto.CreateCashFlowDto
import dto.CsvUploadResultDto
import dto.PagedResponse
import dto.UpdateCashFlowDto
import dto.UpsertBalanceDto
import enums.CategoriaSpesaEnum
import enums.ContoEnum
import enums.TipoMovimentoEnum
import io.ktor.server.plugins.NotFoundException
import mapper.RevolutCsvMapper
import org.slf4j.LoggerFactory
import repository.BalanceRepository
import repository.CashFlowInsertRow
import repository.CashFlowRepository
import util.CsvParser
import util.FinanceExcelExporter

/**
 * Implementazione del servizio per il cash flow.
 *
 * Pipeline CSV:
 *  1. Parsing del CSV grezzo → righe Map<String, String>
 *  2. Mapping conto-specifico → transazioni normalizzate + snapshot saldo (per Revolut)
 *  3. Deduplicazione rispetto al DB tramite externalHash (idempotenza su re-upload)
 *  4. Lookup categorie già note nel DB + classificazione AI (in chunk) solo per i nuovi esercenti
 *  5. Inserimento bulk nel DB + aggiornamento snapshot patrimonio (rispettando eventuali override manuali)
 */
class CashFlowServiceImpl(
    private val aiClassifier: CashFlowClassifier,
    private val cashFlowRepository: CashFlowRepository,
    private val balanceRepository: BalanceRepository
) : CashFlowService {

    private val logger = LoggerFactory.getLogger(CashFlowServiceImpl::class.java)

    override suspend fun processCsv(csv: ByteArray, conto: ContoEnum): CsvUploadResultDto {
        val csvData = CsvParser.parse(csv)
        val totalRows = csvData.rows.size
        logger.info("CSV parsed conto={} rawRows={} headers={}", conto, totalRows, csvData.headers)

        if (conto != ContoEnum.REVOLUT) {
            logger.warn("CSV mapper not yet implemented for conto={}", conto)
            throw ValidationException("Import CSV non ancora supportato per il conto: $conto")
        }

        // 1. Mapping e filtro movimenti interni/annullati
        val mapped = RevolutCsvMapper.map(csvData.rows)
        val filteredOut = (totalRows - mapped.size).coerceAtLeast(0)
        logger.info("Mapped Revolut transactions valid={} filteredOut={}", mapped.size, filteredOut)

        // 2. Estrazione automatica degli snapshot del saldo (Attuale / Risparmi)
        val extractedBalances = RevolutCsvMapper.extractBalances(csvData.rows)
        var balancesUpdated = 0
        extractedBalances.forEach { bal ->
            val saved = balanceRepository.upsert(
                dto = UpsertBalanceDto(
                    data = bal.data,
                    categoria = bal.categoria,
                    conto = conto,
                    saldo = bal.saldo,
                    note = bal.note
                ),
                preserveManualOverride = true
            )
            if (saved != null) {
                balancesUpdated++
            }
        }
        if (balancesUpdated > 0) {
            logger.info("Updated {} balance snapshot(s) from CSV for conto={}", balancesUpdated, conto)
        }

        if (mapped.isEmpty()) {
            logger.info("No valid transactions to insert for conto={}", conto)
            return CsvUploadResultDto(
                totalRows = totalRows,
                filteredOut = filteredOut,
                inserted = 0,
                skippedDuplicates = 0,
                aiClassifiedDescriptions = 0,
                cachedDescriptions = 0,
                balancesUpdated = balancesUpdated
            )
        }

        // 3. Deduplicazione (sia intra-file che rispetto al DB)
        val distinctByHash = mapped.distinctBy { it.externalHash }
        val existingHashes = cashFlowRepository.findExistingHashes(distinctByHash.map { it.externalHash })
        val newTransactions = distinctByHash.filterNot { it.externalHash in existingHashes }
        val skippedDuplicates = mapped.size - newTransactions.size

        if (skippedDuplicates > 0) {
            logger.info("Skipped {} duplicate transaction(s) for conto={}", skippedDuplicates, conto)
        }

        if (newTransactions.isEmpty()) {
            return CsvUploadResultDto(
                totalRows = totalRows,
                filteredOut = filteredOut,
                inserted = 0,
                skippedDuplicates = skippedDuplicates,
                aiClassifiedDescriptions = 0,
                cachedDescriptions = 0,
                balancesUpdated = balancesUpdated
            )
        }

        // 4. Riuso categorie già note nel DB + AI solo per descrizioni nuove
        val uniqueDescriptions = newTransactions.map { it.esercente }.distinct()
        val knownCategories = cashFlowRepository.findKnownCategories(uniqueDescriptions)
        val unknownDescriptions = uniqueDescriptions.filterNot { it.take(128) in knownCategories }

        logger.info(
            "Merchant classification breakdown totalUnique={} cachedFromDb={} toClassifyWithAi={}",
            uniqueDescriptions.size,
            knownCategories.size,
            unknownDescriptions.size
        )

        val aiCategories = if (unknownDescriptions.isNotEmpty()) {
            aiClassifier.classify(unknownDescriptions)
        } else {
            emptyMap()
        }

        // 5. Inserimento bulk
        val rowsToInsert = newTransactions.map { tx ->
            val categoria = knownCategories[tx.esercente.take(128)]
                ?: aiCategories[tx.esercente]
                ?: CategoriaSpesaEnum.ALTRO
            val tipoMovimento = RevolutCsvMapper.determineTipo(tx)

            CashFlowInsertRow(
                data = tx.data,
                conto = conto,
                esercente = tx.esercente,
                importo = tx.importo,
                importoAssoluto = tx.importoAssoluto,
                categoriaOriginale = categoria,
                macroCategoria = categoria,
                note = tx.tipo,
                tipo = tipoMovimento,
                anno = tx.data.year,
                mese = tx.data.monthNumber,
                externalHash = tx.externalHash
            )
        }

        cashFlowRepository.insertBatch(rowsToInsert)
        logger.info("Inserted {} new cashflow transactions for conto={}", rowsToInsert.size, conto)

        return CsvUploadResultDto(
            totalRows = totalRows,
            filteredOut = filteredOut,
            inserted = rowsToInsert.size,
            skippedDuplicates = skippedDuplicates,
            aiClassifiedDescriptions = unknownDescriptions.size,
            cachedDescriptions = knownCategories.size,
            balancesUpdated = balancesUpdated
        )
    }

    override fun searchCashFlow(
        page: Int,
        size: Int,
        conto: ContoEnum?,
        tipo: TipoMovimentoEnum?,
        anno: Int?,
        mese: Int?,
        categoria: CategoriaSpesaEnum?,
        searchQuery: String?,
        sortBy: String?,
        sortDir: String?
    ): PagedResponse<CashFlowDto> {
        logger.info(
            "Searching cashflow page={} size={} conto={} tipo={} anno={} mese={} categoria={} sortBy={} sortDir={}",
            page, size, conto, tipo, anno, mese, categoria, sortBy, sortDir
        )
        return cashFlowRepository.searchCashFlow(
            page = page,
            size = size,
            contoParam = conto,
            tipoParam = tipo,
            annoParam = anno,
            meseParam = mese,
            categoriaParam = categoria,
            searchQuery = searchQuery,
            sortBy = sortBy,
            sortDir = sortDir
        )
    }

    override fun createCashFlow(dto: CreateCashFlowDto): CashFlowDto {
        if (dto.esercente.isBlank()) {
            logger.warn("Create cashflow rejected: blank esercente")
            throw ValidationException("Esercente is required")
        }
        logger.info("Creating manual cashflow entry conto={} esercente={} importo={}", dto.conto, dto.esercente, dto.importo)
        val created = cashFlowRepository.insertManual(dto)
        logger.info("Cashflow entry created id={}", created.id)
        return created
    }

    override fun updateCashFlow(id: Int, dto: UpdateCashFlowDto): CashFlowDto {
        if (dto.esercente != null && dto.esercente.isBlank()) {
            logger.warn("Update cashflow rejected: blank esercente id={}", id)
            throw ValidationException("Esercente cannot be blank")
        }
        logger.info("Updating cashflow entry id={}", id)
        val updated = cashFlowRepository.update(id, dto) ?: run {
            logger.warn("Cashflow entry not found for update id={}", id)
            throw NotFoundException("CashFlow entry not found: $id")
        }
        logger.info("Cashflow entry updated id={}", id)
        return updated
    }

    override fun deleteCashFlow(id: Int) {
        logger.info("Deleting cashflow entry id={}", id)
        val deleted = cashFlowRepository.delete(id)
        if (!deleted) {
            logger.warn("Cashflow entry not found for delete id={}", id)
            throw NotFoundException("CashFlow entry not found: $id")
        }
        logger.info("Cashflow entry deleted id={}", id)
    }

    override fun getSummary(
        anno: Int?,
        mese: Int?,
        conto: ContoEnum?,
        categoria: CategoriaSpesaEnum?,
        tipo: TipoMovimentoEnum?
    ): CashFlowSummaryDto {
        logger.info(
            "Computing cashflow summary anno={} mese={} conto={} categoria={} tipo={}",
            anno, mese, conto, categoria, tipo
        )
        return cashFlowRepository.getSummary(
            annoParam = anno,
            meseParam = mese,
            contoParam = conto,
            categoriaParam = categoria,
            tipoParam = tipo
        )
    }

    override fun exportExcel(
        conto: ContoEnum?,
        tipo: TipoMovimentoEnum?,
        anno: Int?,
        mese: Int?,
        categoria: CategoriaSpesaEnum?,
        searchQuery: String?,
        sortBy: String?,
        sortDir: String?
    ): ByteArray {
        logger.info(
            "Exporting finances to Excel anno={} mese={} conto={} categoria={} tipo={}",
            anno, mese, conto, categoria, tipo
        )
        val transactions = cashFlowRepository.findAllFiltered(
            contoParam = conto,
            tipoParam = tipo,
            annoParam = anno,
            meseParam = mese,
            categoriaParam = categoria,
            searchQuery = searchQuery,
            sortBy = sortBy,
            sortDir = sortDir
        )
        val summary = cashFlowRepository.getSummary(
            annoParam = anno,
            meseParam = mese,
            contoParam = conto,
            categoriaParam = categoria,
            tipoParam = tipo
        )
        val balances = balanceRepository.findAll(
            annoParam = anno,
            meseParam = mese,
            contoParam = conto
        )
        val balanceSummary = balanceRepository.getSummary(annoFilter = anno)

        return FinanceExcelExporter.generate(
            transactions = transactions,
            summary = summary,
            balances = balances,
            balanceSummary = balanceSummary
        )
    }
}
