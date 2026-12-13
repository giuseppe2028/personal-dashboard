package controller

import dto.CreateCashFlowDto
import dto.FinanceEnumsDto
import dto.UpdateCashFlowDto
import enums.CategoriaContoEnum
import enums.CategoriaSpesaEnum
import enums.ContoEnum
import enums.TipoMovimentoEnum
import io.ktor.http.*
import io.ktor.http.content.*
import io.ktor.server.request.*
import io.ktor.server.response.*
import io.ktor.server.routing.*
import org.slf4j.LoggerFactory
import service.CashFlowService
import java.io.ByteArrayOutputStream
import java.io.InputStream

private val logger = LoggerFactory.getLogger("controller.CashFlowController")
private const val MAX_CSV_BYTES = 5 * 1024 * 1024 // 5 MB max

private fun readBytesLimited(stream: InputStream, maxBytes: Int): ByteArray? {
    val out = ByteArrayOutputStream()
    val buffer = ByteArray(8192)
    var total = 0
    while (true) {
        val read = stream.read(buffer)
        if (read == -1) break
        total += read
        if (total > maxBytes) return null
        out.write(buffer, 0, read)
    }
    return out.toByteArray()
}

fun Route.cashFlowRoutes(cashFlowService: CashFlowService) {
    route("/api/cashflow") {

        /**
         * GET /api/cashflow
         *
         * Ricerca paginata, filtrabile e ordinabile dei movimenti di cashflow.
         * Query params:
         *   page, size, conto, tipo, anno, mese, categoria, q, sortBy, sortDir
         */
        get {
            val page = call.request.queryParameters["page"]?.toIntOrNull() ?: 1
            val size = call.request.queryParameters["size"]?.toIntOrNull() ?: 50
            val anno = call.request.queryParameters["anno"]?.toIntOrNull()
            val mese = call.request.queryParameters["mese"]?.toIntOrNull()
            val q = call.request.queryParameters["q"]
            val sortBy = call.request.queryParameters["sortBy"]
            val sortDir = call.request.queryParameters["sortDir"]

            val conto = call.request.queryParameters["conto"]?.takeIf { it.isNotBlank() }?.let { raw ->
                runCatching { ContoEnum.valueOf(raw.trim().uppercase()) }.getOrNull()
                    ?: return@get call.respond(
                        HttpStatusCode.BadRequest,
                        mapOf("error" to "Conto non valido: '$raw'")
                    )
            }

            val tipo = call.request.queryParameters["tipo"]?.takeIf { it.isNotBlank() }?.let { raw ->
                runCatching { TipoMovimentoEnum.valueOf(raw.trim().uppercase()) }.getOrNull()
                    ?: return@get call.respond(
                        HttpStatusCode.BadRequest,
                        mapOf("error" to "Tipo movimento non valido: '$raw'")
                    )
            }

            val categoria = call.request.queryParameters["categoria"]?.takeIf { it.isNotBlank() }?.let { raw ->
                runCatching { CategoriaSpesaEnum.valueOf(raw.trim().uppercase()) }.getOrNull()
                    ?: return@get call.respond(
                        HttpStatusCode.BadRequest,
                        mapOf("error" to "Categoria spesa non valida: '$raw'")
                    )
            }

            val result = cashFlowService.searchCashFlow(
                page = page,
                size = size,
                conto = conto,
                tipo = tipo,
                anno = anno,
                mese = mese,
                categoria = categoria,
                searchQuery = q,
                sortBy = sortBy,
                sortDir = sortDir
            )
            call.respond(result)
        }

        /**
         * POST /api/cashflow
         * Inserimento manuale di una singola riga di cashflow.
         */
        post {
            val dto = call.receive<CreateCashFlowDto>()
            val created = cashFlowService.createCashFlow(dto)
            call.respond(HttpStatusCode.Created, created)
        }

        /**
         * PUT /api/cashflow/{id}
         * Modifica di una riga di cashflow esistente (es. correzione categoria AI).
         */
        put("/{id}") {
            val id = call.parameters["id"]?.toIntOrNull()
                ?: return@put call.respond(HttpStatusCode.BadRequest, mapOf("error" to "Invalid id"))
            val dto = call.receive<UpdateCashFlowDto>()
            val updated = cashFlowService.updateCashFlow(id, dto)
            call.respond(HttpStatusCode.OK, updated)
        }

        /**
         * DELETE /api/cashflow/{id}
         * Eliminazione di una riga di cashflow per id.
         */
        delete("/{id}") {
            val id = call.parameters["id"]?.toIntOrNull()
                ?: return@delete call.respond(HttpStatusCode.BadRequest, mapOf("error" to "Invalid id"))
            cashFlowService.deleteCashFlow(id)
            call.respond(HttpStatusCode.NoContent)
        }

        /**
         * GET /api/cashflow/summary
         * Restituisce totali (entrate, uscite, trasferimenti, netto), breakdown per categoria
         * e trend mensile per i grafici.
         */
        get("/summary") {
            val anno = call.request.queryParameters["anno"]?.toIntOrNull()
            val mese = call.request.queryParameters["mese"]?.toIntOrNull()

            val conto = call.request.queryParameters["conto"]?.takeIf { it.isNotBlank() }?.let { raw ->
                runCatching { ContoEnum.valueOf(raw.trim().uppercase()) }.getOrNull()
                    ?: return@get call.respond(
                        HttpStatusCode.BadRequest,
                        mapOf("error" to "Conto non valido: '$raw'")
                    )
            }

            val categoria = call.request.queryParameters["categoria"]?.takeIf { it.isNotBlank() }?.let { raw ->
                runCatching { CategoriaSpesaEnum.valueOf(raw.trim().uppercase()) }.getOrNull()
                    ?: return@get call.respond(
                        HttpStatusCode.BadRequest,
                        mapOf("error" to "Categoria spesa non valida: '$raw'")
                    )
            }

            val tipo = call.request.queryParameters["tipo"]?.takeIf { it.isNotBlank() }?.let { raw ->
                runCatching { TipoMovimentoEnum.valueOf(raw.trim().uppercase()) }.getOrNull()
                    ?: return@get call.respond(
                        HttpStatusCode.BadRequest,
                        mapOf("error" to "Tipo movimento non valido: '$raw'")
                    )
            }

            val summary = cashFlowService.getSummary(
                anno = anno,
                mese = mese,
                conto = conto,
                categoria = categoria,
                tipo = tipo
            )
            call.respond(summary)
        }

        /**
         * GET /api/cashflow/export
         * Esporta Riepilogo, CashFlow (filtrato) e Patrimonio in formato Excel nativo (.xlsx).
         */
        get("/export") {
            val anno = call.request.queryParameters["anno"]?.toIntOrNull()
            val mese = call.request.queryParameters["mese"]?.toIntOrNull()
            val q = call.request.queryParameters["q"]
            val sortBy = call.request.queryParameters["sortBy"]
            val sortDir = call.request.queryParameters["sortDir"]

            val conto = call.request.queryParameters["conto"]?.takeIf { it.isNotBlank() }?.let { raw ->
                runCatching { ContoEnum.valueOf(raw.trim().uppercase()) }.getOrNull()
                    ?: return@get call.respond(
                        HttpStatusCode.BadRequest,
                        mapOf("error" to "Conto non valido: '$raw'")
                    )
            }

            val tipo = call.request.queryParameters["tipo"]?.takeIf { it.isNotBlank() }?.let { raw ->
                runCatching { TipoMovimentoEnum.valueOf(raw.trim().uppercase()) }.getOrNull()
                    ?: return@get call.respond(
                        HttpStatusCode.BadRequest,
                        mapOf("error" to "Tipo movimento non valido: '$raw'")
                    )
            }

            val categoria = call.request.queryParameters["categoria"]?.takeIf { it.isNotBlank() }?.let { raw ->
                runCatching { CategoriaSpesaEnum.valueOf(raw.trim().uppercase()) }.getOrNull()
                    ?: return@get call.respond(
                        HttpStatusCode.BadRequest,
                        mapOf("error" to "Categoria spesa non valida: '$raw'")
                    )
            }

            val xlsxBytes = cashFlowService.exportExcel(
                conto = conto,
                tipo = tipo,
                anno = anno,
                mese = mese,
                categoria = categoria,
                searchQuery = q,
                sortBy = sortBy,
                sortDir = sortDir
            )

            val suffix = listOfNotNull(
                anno?.toString(),
                mese?.toString()?.padStart(2, '0')
            ).joinToString("_").let { if (it.isNotEmpty()) "_$it" else "" }
            val filename = "finanze$suffix.xlsx"

            call.response.header(
                HttpHeaders.ContentDisposition,
                ContentDisposition.Attachment.withParameter(
                    ContentDisposition.Parameters.FileName,
                    filename
                ).toString()
            )
            call.respondBytes(
                bytes = xlsxBytes,
                contentType = ContentType.parse("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
            )
        }

        /**
         * GET /api/cashflow/enums
         * Espone tutti i valori configurati per popolare dropdown e filtri lato frontend.
         */
        get("/enums") {
            call.respond(
                FinanceEnumsDto(
                    conti = ContoEnum.entries,
                    categorieConto = CategoriaContoEnum.entries,
                    categorieSpesa = CategoriaSpesaEnum.entries,
                    tipiMovimento = TipoMovimentoEnum.entries
                )
            )
        }

        /**
         * POST /api/cashflow/upload
         *
         * Accetta un multipart/form-data con:
         *   - conto: nome del conto (es. REVOLUT, UNICREDIT)
         *   - file: file CSV esportato dalla banca
         */
        post("/upload") {
            val multipart = call.receiveMultipart()

            var contoRicevuto: String? = null
            var fileContent: ByteArray? = null
            var fileTooLarge = false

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
                                val limited = part.streamProvider().use { input ->
                                    readBytesLimited(input, MAX_CSV_BYTES)
                                }
                                if (limited == null) {
                                    fileTooLarge = true
                                } else {
                                    fileContent = limited
                                }
                            }
                        }
                        else -> {}
                    }
                } finally {
                    part.dispose()
                }
            }

            if (fileTooLarge) {
                logger.warn("CSV upload rejected: stream exceeded {} bytes", MAX_CSV_BYTES)
                call.respond(
                    HttpStatusCode.PayloadTooLarge,
                    mapOf("error" to "Il file CSV supera il limite massimo di 5 MB")
                )
                return@post
            }

            val contoStr = contoRicevuto?.trim()
            val bytes = fileContent

            if (contoStr.isNullOrBlank() || bytes == null || bytes.isEmpty()) {
                logger.warn("CSV upload rejected: missing conto or empty file")
                call.respond(
                    HttpStatusCode.BadRequest,
                    mapOf("error" to "Devi specificare il campo 'conto' e allegare un 'file' CSV non vuoto")
                )
                return@post
            }

            if (bytes.size > MAX_CSV_BYTES) {
                logger.warn("CSV upload rejected: file too large sizeBytes={}", bytes.size)
                call.respond(
                    HttpStatusCode.PayloadTooLarge,
                    mapOf("error" to "Il file CSV supera il limite massimo di 5 MB")
                )
                return@post
            }

            val conto = runCatching { ContoEnum.valueOf(contoStr.uppercase()) }.getOrNull()
            if (conto == null) {
                logger.warn("CSV upload rejected: invalid conto={}", contoStr)
                call.respond(
                    HttpStatusCode.BadRequest,
                    mapOf("error" to "Conto non valido: '$contoStr'. Valori accettati: ${ContoEnum.entries.joinToString()}")
                )
                return@post
            }

            logger.info("Processing CSV upload conto={} sizeBytes={}", conto, bytes.size)
            val result = cashFlowService.processCsv(bytes, conto)
            call.respond(HttpStatusCode.Created, result)
        }
    }
}
