package controller

import dto.CalculateBalanceRequestDto
import dto.UpsertBalanceDto
import enums.CategoriaContoEnum
import enums.ContoEnum
import io.ktor.http.*
import io.ktor.server.request.*
import io.ktor.server.response.*
import io.ktor.server.routing.*
import service.BalanceService

fun Route.balanceRoutes(balanceService: BalanceService) {
    route("/api/balance") {

        /**
         * GET /api/balance
         * Lista degli snapshot di patrimonio con filtri (anno, mese, conto, categoria)
         * e ordinamento (sortBy, sortDir).
         */
        get {
            val anno = call.request.queryParameters["anno"]?.toIntOrNull()
            val mese = call.request.queryParameters["mese"]?.toIntOrNull()
            val sortBy = call.request.queryParameters["sortBy"]
            val sortDir = call.request.queryParameters["sortDir"]

            val conto = call.request.queryParameters["conto"]?.takeIf { it.isNotBlank() }?.let { raw ->
                runCatching { ContoEnum.valueOf(raw.trim().uppercase()) }.getOrNull()
                    ?: return@get call.respond(
                        HttpStatusCode.BadRequest,
                        mapOf("error" to "Conto non valido: '$raw'")
                    )
            }

            val categoria = call.request.queryParameters["categoria"]?.takeIf { it.isNotBlank() }?.let { raw ->
                runCatching { CategoriaContoEnum.valueOf(raw.trim().uppercase()) }.getOrNull()
                    ?: return@get call.respond(
                        HttpStatusCode.BadRequest,
                        mapOf("error" to "Categoria conto non valida: '$raw'")
                    )
            }

            val balances = balanceService.getAllBalances(
                anno = anno,
                mese = mese,
                conto = conto,
                categoria = categoria,
                sortBy = sortBy,
                sortDir = sortDir
            )
            call.respond(balances)
        }

        /**
         * GET /api/balance/summary
         * Riepilogo del patrimonio: totale attuale, composizione per categoria conto
         * e andamento storico mensile.
         */
        get("/summary") {
            val anno = call.request.queryParameters["anno"]?.toIntOrNull()
            val summary = balanceService.getSummary(anno = anno)
            call.respond(summary)
        }

        /**
         * GET /api/balance/{id}
         */
        get("/{id}") {
            val id = call.parameters["id"]?.toIntOrNull()
                ?: return@get call.respond(HttpStatusCode.BadRequest, mapOf("error" to "Invalid id"))
            val balance = balanceService.getBalanceById(id)
            call.respond(balance)
        }

        /**
         * POST /api/balance
         * Inserimento manuale (o override dello snapshot mensile) del patrimonio.
         */
        post {
            val dto = call.receive<UpsertBalanceDto>()
            val saved = balanceService.upsertBalance(dto)
            call.respond(HttpStatusCode.Created, saved)
        }

        /**
         * PUT /api/balance/{id}
         * Modifica / override manuale di uno snapshot esistente per id.
         */
        put("/{id}") {
            val id = call.parameters["id"]?.toIntOrNull()
                ?: return@put call.respond(HttpStatusCode.BadRequest, mapOf("error" to "Invalid id"))
            val dto = call.receive<UpsertBalanceDto>()
            val updated = balanceService.updateBalance(id, dto)
            call.respond(updated)
        }

        /**
         * DELETE /api/balance/{id}
         * Elimina uno snapshot di patrimonio per id.
         */
        delete("/{id}") {
            val id = call.parameters["id"]?.toIntOrNull()
                ?: return@delete call.respond(HttpStatusCode.BadRequest, mapOf("error" to "Invalid id"))
            balanceService.deleteBalance(id)
            call.respond(HttpStatusCode.NoContent)
        }

        /**
         * POST /api/balance/calculate
         * Calcola automaticamente il saldo di un conto dai movimenti del CashFlow
         * e salva lo snapshot nella tabella Balance.
         */
        post("/calculate") {
            val request = call.receive<CalculateBalanceRequestDto>()
            val saved = balanceService.calculateAndSaveBalance(request)
            call.respond(HttpStatusCode.OK, saved)
        }
    }
}
