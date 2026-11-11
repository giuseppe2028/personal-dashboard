package controller

import enums.ContoEnum
import io.ktor.http.*
import io.ktor.http.content.*
import io.ktor.server.request.*
import io.ktor.server.response.*
import io.ktor.server.routing.*
import service.CashFlowService

fun Route.cashFlowRoutes(cashFlowService: CashFlowService) {
    route("/api/cashflow") {

        /**
         * POST /api/cashflow/upload
         *
         * Accetta un multipart/form-data con:
         *   - conto: nome del conto (es. REVOLUT, UNICREDIT)
         *   - file: file CSV esportato dalla banca
         *
         * Il servizio parsa il CSV, chiama Gemini per classificare le transazioni
         * e le salva nel DB nella categoria corretta.
         */
        post("/upload") {
            val multipart = call.receiveMultipart()

            var contoRicevuto: String? = null
            var fileContent: ByteArray? = null

            multipart.forEachPart { part ->
                try {
                    when (part) {
                        is PartData.FormItem -> {
                            if (part.name == "conto") {
                                contoRicevuto = part.value
                            }
                        }
                        is PartData.FileItem -> {
                            if (part.name == "file") {
                                fileContent = part.streamProvider().readBytes()
                            }
                        }
                        else -> {}
                    }
                } finally {
                    part.dispose()
                }
            }

            val contoStr = contoRicevuto?.trim()
            val bytes = fileContent

            if (contoStr.isNullOrBlank() || bytes == null) {
                call.respond(
                    HttpStatusCode.BadRequest,
                    "Devi specificare il campo 'conto' e allegare un 'file' CSV"
                )
                return@post
            }

            val conto = runCatching { ContoEnum.valueOf(contoStr.uppercase()) }.getOrNull()
            if (conto == null) {
                call.respond(
                    HttpStatusCode.BadRequest,
                    "Conto non valido: '$contoStr'. Valori accettati: ${ContoEnum.entries.joinToString()}"
                )
                return@post
            }

            try {
                cashFlowService.processCsv(bytes, conto)
                call.respond(HttpStatusCode.Created, "CSV elaborato con successo")
            } catch (e: Exception) {
                call.respond(
                    HttpStatusCode.InternalServerError,
                    "Errore durante l'elaborazione del CSV: ${e.message}"
                )
            }
        }
    }
}