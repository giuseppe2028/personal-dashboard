package service

import data.CashFlowTable
import enums.CategoriaSpesaEnum
import enums.ContoEnum
import mapper.RevolutCsvMapper
import org.jetbrains.exposed.v1.jdbc.insert
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.slf4j.LoggerFactory
import util.CsvParser

/**
 * Implementazione del servizio per il cash flow.
 *
 * Pipeline:
 *  1. Parsing del CSV grezzo → righe Map<String, String>
 *  2. Mapping Revolut-specifico → RevolutTransactionDto (filtro movimenti interni)
 *  3. Deduplicazione delle descrizioni → batch unico per la chiamata AI
 *  4. Classificazione AI via [CashFlowAiService] → mappa descrizione → categoria
 *  5. Inserimento bulk nel DB via Exposed
 */
class CashFlowServiceImpl(
    private val aiService: CashFlowAiService
) : CashFlowService {

    private val logger = LoggerFactory.getLogger(CashFlowServiceImpl::class.java)

    override suspend fun processCsv(csv: ByteArray, conto: ContoEnum) {
        // 1. Parsing CSV generico
        val csvData = CsvParser.parse(csv)
        logger.info("CSV parsed: ${csvData.rows.size} raw rows, headers: ${csvData.headers}")

        // 2. Mapping in base al conto (per ora solo Revolut)
        val transactions = when (conto) {
            ContoEnum.REVOLUT -> RevolutCsvMapper.map(csvData.rows)
            else -> {
                logger.warn("Mapper non implementato per il conto $conto, skip")
                return
            }
        }
        logger.info("Transactions after mapping & filtering: ${transactions.size}")

        if (transactions.isEmpty()) {
            logger.info("Nessuna transazione da processare, terminato.")
            return
        }

        // 3. Deduplicazione descrizioni per minimizzare le chiamate AI
        val uniqueDescriptions = transactions.map { it.esercente }.distinct()
        logger.info("Unique descriptions to classify: ${uniqueDescriptions.size}")

        // 4. Classificazione AI
        val categoryMap: Map<String, CategoriaSpesaEnum> = aiService.classify(uniqueDescriptions)

        // 5. Salvataggio nel DB
        transaction {
            transactions.forEach { tx ->
                val categoria = categoryMap[tx.esercente] ?: CategoriaSpesaEnum.ALTRO
                val tipoMovimento = RevolutCsvMapper.determineTipo(tx)

                CashFlowTable.insert { row ->
                    row[CashFlowTable.data]              = tx.data
                    row[CashFlowTable.conto]             = conto
                    row[CashFlowTable.esercente]         = tx.esercente.take(128)
                    row[CashFlowTable.importo]           = tx.importo
                    row[CashFlowTable.importoAssoluto]   = tx.importoAssoluto
                    row[CashFlowTable.categoriaOriginale] = categoria
                    row[CashFlowTable.macroCategoria]    = categoria
                    row[CashFlowTable.note]              = tx.tipo.take(128)
                    row[CashFlowTable.tipo]              = tipoMovimento
                    row[CashFlowTable.anno]              = tx.data.year
                    row[CashFlowTable.mese]              = tx.data.monthNumber
                }
            }
            logger.info("Inserted ${transactions.size} transactions into DB")
        }
    }
}
