package dto

import enums.CategoriaContoEnum
import kotlinx.datetime.LocalDate

/**
 * Rappresenta una singola transazione estratta dal CSV di Revolut,
 * già normalizzata e pronta per essere classificata e salvata.
 */
data class RevolutTransactionDto(
    val data: LocalDate,
    val esercente: String,
    val importo: Double,
    val importoAssoluto: Double,
    val descrizioneOriginale: String,
    val prodotto: String,       // "Attuale" | "Risparmi"
    val tipo: String,           // "Pagamento con carta" | "Pagamento" | "Ricarica"
    val externalHash: String
)

/**
 * Snapshot del saldo estratto automaticamente dalle righe del CSV Revolut
 * (uno per coppia prodotto / anno-mese, basato sull'ultima operazione completata).
 */
data class ExtractedBalanceDto(
    val data: LocalDate,
    val categoria: CategoriaContoEnum,
    val saldo: Double,
    val note: String
)
