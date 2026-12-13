package mapper

import dto.ExtractedBalanceDto
import dto.RevolutTransactionDto
import enums.CategoriaContoEnum
import enums.TipoMovimentoEnum
import kotlinx.datetime.LocalDate
import kotlinx.datetime.toKotlinLocalDate
import java.security.MessageDigest
import java.time.LocalDateTime
import java.time.format.DateTimeFormatter

/**
 * Mappa le righe grezze del CSV Revolut in [RevolutTransactionDto],
 * applicando filtri per escludere movimenti interni (Risparmi / "Accredita EUR")
 * e operazioni annullate, ed estraendo gli snapshot del saldo per il patrimonio.
 *
 * Colonne attese nel CSV Revolut (italiano):
 *   Tipo, Prodotto, Data di inizio, Data di completamento, Descrizione, Importo, Costo, Valuta, State, Saldo
 */
object RevolutCsvMapper {

    private val formatter = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss")

    /** Righe da ignorare completamente nel cashflow */
    private val IGNORE_PRODOTTO = setOf("Risparmi")
    private val IGNORE_DESCRIZIONE_PREFIXES = listOf("Accredita EUR")
    private val IGNORE_STATI = setOf("OPERAZIONE ANNULLATA")

    fun map(rows: List<Map<String, String>>): List<RevolutTransactionDto> {
        return rows.mapNotNull { row ->
            runCatching { mapRow(row) }.getOrNull()
        }
    }

    /**
     * Estrae l'ultimo saldo completato per ciascuna coppia (Prodotto, Anno, Mese)
     * in modo da poter aggiornare automaticamente gli snapshot in BalanceTable.
     */
    fun extractBalances(rows: List<Map<String, String>>): List<ExtractedBalanceDto> {
        data class ParsedBalanceRow(
            val index: Int,
            val prodotto: String,
            val categoria: CategoriaContoEnum,
            val dateTime: LocalDateTime,
            val saldo: Double
        )

        val parsed = rows.mapIndexedNotNull { index, row ->
            runCatching {
                val stato = row["State"]?.trim() ?: ""
                if (stato != "COMPLETATO") return@mapIndexedNotNull null

                val prodotto = row["Prodotto"]?.trim()?.takeIf { it.isNotBlank() }
                    ?: return@mapIndexedNotNull null
                val saldo = row["Saldo"]?.trim()?.replace(",", ".")?.toDoubleOrNull()
                    ?: return@mapIndexedNotNull null

                val dataStr = row["Data di completamento"]?.trim()
                    ?.takeIf { it.isNotBlank() }
                    ?: row["Data di inizio"]?.trim()?.takeIf { it.isNotBlank() }
                    ?: return@mapIndexedNotNull null

                val dateTime = LocalDateTime.parse(dataStr, formatter)
                val categoria = mapProdottoToCategoria(prodotto)

                ParsedBalanceRow(index, prodotto, categoria, dateTime, saldo)
            }.getOrNull()
        }

        return parsed
            .groupBy { Triple(it.categoria, it.dateTime.year, it.dateTime.monthValue) }
            .values
            .mapNotNull { group ->
                val latest = group.maxWithOrNull(
                    compareBy<ParsedBalanceRow> { it.dateTime }.thenBy { it.index }
                ) ?: return@mapNotNull null

                ExtractedBalanceDto(
                    data = latest.dateTime.toLocalDate().toKotlinLocalDate(),
                    categoria = latest.categoria,
                    saldo = latest.saldo,
                    note = "Auto CSV Revolut (${latest.prodotto})"
                )
            }
    }

    private fun mapProdottoToCategoria(prodotto: String): CategoriaContoEnum {
        return when (prodotto.lowercase()) {
            "attuale"  -> CategoriaContoEnum.LIQUIDITA
            "risparmi" -> CategoriaContoEnum.CONTO_DEPOSITO
            else       -> CategoriaContoEnum.ALTRO
        }
    }

    private fun mapRow(row: Map<String, String>): RevolutTransactionDto? {
        val prodotto = row["Prodotto"]?.trim() ?: return null
        val stato    = row["State"]?.trim() ?: ""
        val descrizione = row["Descrizione"]?.trim() ?: ""

        // Escludiamo il pocket "Risparmi" (movimenti interni al vault)
        if (prodotto in IGNORE_PRODOTTO) return null

        // Escludiamo operazioni annullate
        if (stato in IGNORE_STATI) return null

        // Escludiamo trasferimenti automatici verso il pocket risparmio
        if (IGNORE_DESCRIZIONE_PREFIXES.any { descrizione.startsWith(it) }) return null

        val tipo          = row["Tipo"]?.trim() ?: ""
        val dataInizio    = row["Data di inizio"]?.trim() ?: ""
        val dataCompl     = row["Data di completamento"]?.trim() ?: ""
        val dataStr       = dataCompl.takeIf { it.isNotBlank() }
            ?: dataInizio.takeIf { it.isNotBlank() }
            ?: return null

        val javaLocalDate = LocalDateTime.parse(dataStr, formatter).toLocalDate()
        val data: LocalDate = javaLocalDate.toKotlinLocalDate()

        val importoRaw = row["Importo"]?.trim() ?: return null
        val importo = importoRaw.replace(",", ".").toDoubleOrNull() ?: return null
        val saldoRaw = row["Saldo"]?.trim() ?: ""

        // La "descrizione" del CSV diventa il nostro "esercente" da classificare
        val esercente = descrizione.ifBlank { return null }

        val externalHash = sha256("REVOLUT|$prodotto|$tipo|$dataInizio|$dataCompl|$descrizione|$importoRaw|$saldoRaw")

        return RevolutTransactionDto(
            data = data,
            esercente = esercente,
            importo = importo,
            importoAssoluto = kotlin.math.abs(importo),
            descrizioneOriginale = descrizione,
            prodotto = prodotto,
            tipo = tipo,
            externalHash = externalHash
        )
    }

    /**
     * Determina il tipo di movimento in base al tipo Revolut e all'importo.
     * Le ricariche del conto (es. Apple Pay) con importo positivo vengono classificate come ENTRATA.
     */
    fun determineTipo(tx: RevolutTransactionDto): TipoMovimentoEnum {
        return when {
            tx.tipo.equals("Ricarica", ignoreCase = true)      ->
                if (tx.importo >= 0) TipoMovimentoEnum.ENTRATA else TipoMovimentoEnum.USCITA
            tx.tipo.equals("Trasferimento", ignoreCase = true) -> TipoMovimentoEnum.TRASFERIMENTO
            tx.importo > 0                                     -> TipoMovimentoEnum.ENTRATA
            tx.importo < 0                                     -> TipoMovimentoEnum.USCITA
            else                                               -> TipoMovimentoEnum.TRASFERIMENTO
        }
    }

    private fun sha256(input: String): String {
        val digest = MessageDigest.getInstance("SHA-256").digest(input.toByteArray(Charsets.UTF_8))
        return digest.joinToString("") { "%02x".format(it) }
    }
}
