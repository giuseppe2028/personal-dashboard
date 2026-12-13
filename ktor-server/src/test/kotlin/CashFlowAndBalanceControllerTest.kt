package com.kotlin

import config.configureStatusPages
import controller.balanceRoutes
import controller.cashFlowRoutes
import dto.CalculateBalanceRequestDto
import dto.CreateCashFlowDto
import dto.UpdateCashFlowDto
import dto.UpsertBalanceDto
import enums.CategoriaContoEnum
import enums.CategoriaSpesaEnum
import enums.ContoEnum
import enums.TipoMovimentoEnum
import io.ktor.client.request.delete
import io.ktor.client.request.forms.MultiPartFormDataContent
import io.ktor.client.request.forms.formData
import io.ktor.client.request.get
import io.ktor.client.request.post
import io.ktor.client.request.put
import io.ktor.client.request.setBody
import io.ktor.client.statement.bodyAsBytes
import io.ktor.client.statement.bodyAsText
import io.ktor.http.ContentType
import io.ktor.http.Headers
import io.ktor.http.HttpHeaders
import io.ktor.http.HttpStatusCode
import io.ktor.http.contentType
import io.ktor.server.routing.routing
import io.ktor.server.testing.testApplication
import kotlinx.datetime.LocalDate
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import repository.BalanceRepository
import repository.CashFlowRepository
import service.BalanceServiceImpl
import service.CashFlowClassifier
import service.CashFlowServiceImpl
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertContains
import kotlin.test.assertEquals

class CashFlowAndBalanceControllerTest {

    private val fakeClassifier = object : CashFlowClassifier {
        override suspend fun classify(descriptions: List<String>): Map<String, CategoriaSpesaEnum> {
            return descriptions.associateWith { desc ->
                when {
                    desc.equals("Conad", ignoreCase = true) -> CategoriaSpesaEnum.SPESA
                    desc.equals("iliad", ignoreCase = true) -> CategoriaSpesaEnum.ABBONAMENTI
                    else -> CategoriaSpesaEnum.ALTRO
                }
            }
        }
    }

    @BeforeTest
    fun setUp() {
        TestDb.setup()
    }

    private fun testApp(block: suspend io.ktor.server.testing.ApplicationTestBuilder.() -> Unit) = testApplication {
        application {
            configureSerialization()
            configureStatusPages()
            val cashFlowRepo = CashFlowRepository()
            val balanceRepo = BalanceRepository()
            val cashFlowService = CashFlowServiceImpl(fakeClassifier, cashFlowRepo, balanceRepo)
            val balanceService = BalanceServiceImpl(balanceRepo)
            routing {
                cashFlowRoutes(cashFlowService)
                balanceRoutes(balanceService)
            }
        }
        block()
    }

    @Test
    fun `GET api cashflow enums returns all finance enums`() = testApp {
        val resp = client.get("/api/cashflow/enums")
        assertEquals(HttpStatusCode.OK, resp.status)
        val body = resp.bodyAsText()
        assertContains(body, "UNICREDIT")
        assertContains(body, "REVOLUT")
        assertContains(body, "CONTO_TITOLI")
        assertContains(body, "UTENZE_DOMESTICHE")
        assertContains(body, "TRASFERIMENTO")
    }

    @Test
    fun `POST and GET api cashflow and summary work end-to-end`() = testApp {
        val dto = CreateCashFlowDto(
            data = LocalDate(2026, 10, 15),
            conto = ContoEnum.UNICREDIT,
            esercente = "Affitto Ottobre",
            importo = -800.0,
            categoriaOriginale = CategoriaSpesaEnum.AFFITTO,
            note = "Canone mensile",
            tipo = TipoMovimentoEnum.USCITA
        )

        val postResp = client.post("/api/cashflow") {
            contentType(ContentType.Application.Json)
            setBody(Json.encodeToString(dto))
        }
        assertEquals(HttpStatusCode.Created, postResp.status)
        assertContains(postResp.bodyAsText(), "Affitto Ottobre")

        val listResp = client.get("/api/cashflow?anno=2026&mese=10&conto=UNICREDIT&sortBy=importo&sortDir=asc")
        assertEquals(HttpStatusCode.OK, listResp.status)
        assertContains(listResp.bodyAsText(), "\"totalElements\":1")

        val summaryResp = client.get("/api/cashflow/summary?anno=2026&mese=10")
        assertEquals(HttpStatusCode.OK, summaryResp.status)
        assertContains(summaryResp.bodyAsText(), "\"totaleUscite\":800.0")

        // PUT /api/cashflow/{id} updates category and note
        val id = Json.parseToJsonElement(postResp.bodyAsText()).jsonObject["id"]!!.jsonPrimitive.content
        val putResp = client.put("/api/cashflow/$id") {
            contentType(ContentType.Application.Json)
            setBody(
                Json.encodeToString(
                    UpdateCashFlowDto(
                        macroCategoria = CategoriaSpesaEnum.UTENZE_DOMESTICHE,
                        note = "Categoria corretta"
                    )
                )
            )
        }
        assertEquals(HttpStatusCode.OK, putResp.status)
        val putBody = putResp.bodyAsText()
        assertContains(putBody, "UTENZE_DOMESTICHE")
        assertContains(putBody, "Categoria corretta")

        // DELETE /api/cashflow/{id} removes the record
        val delResp = client.delete("/api/cashflow/$id")
        assertEquals(HttpStatusCode.NoContent, delResp.status)

        val afterDelList = client.get("/api/cashflow")
        assertContains(afterDelList.bodyAsText(), "\"totalElements\":0")
    }

    @Test
    fun `POST api cashflow upload parses multipart Revolut CSV and populates both cashflow and balance`() = testApp {
        val csv = """
            Tipo,Prodotto,Data di inizio,Data di completamento,Descrizione,Importo,Costo,Valuta,State,Saldo
            Pagamento con carta,Attuale,2026-10-23 08:09:49,2026-10-24 06:37:49,iliad,-9.99,0.00,EUR,COMPLETATO,85.35
            Pagamento con carta,Attuale,2026-10-23 20:33:16,2026-10-24 13:10:37,Conad,-24.76,0.00,EUR,COMPLETATO,51.79
        """.trimIndent()

        val uploadResp = client.post("/api/cashflow/upload") {
            setBody(
                MultiPartFormDataContent(
                    formData {
                        append("conto", "REVOLUT")
                        append(
                            "file",
                            csv.toByteArray(),
                            Headers.build {
                                append(HttpHeaders.ContentType, "text/csv")
                                append(HttpHeaders.ContentDisposition, "filename=\"revolut.csv\"")
                            }
                        )
                    }
                )
            )
        }

        assertEquals(HttpStatusCode.Created, uploadResp.status)
        val uploadBody = uploadResp.bodyAsText()
        assertContains(uploadBody, "\"inserted\":2")
        assertContains(uploadBody, "\"balancesUpdated\":1")

        // Verify balance was automatically extracted
        val balanceSummaryResp = client.get("/api/balance/summary")
        assertEquals(HttpStatusCode.OK, balanceSummaryResp.status)
        assertContains(balanceSummaryResp.bodyAsText(), "\"totalePatrimonio\":51.79")

        // Verify GET /api/cashflow/export returns a valid multi-sheet .xlsx workbook
        val exportResp = client.get("/api/cashflow/export?anno=2026&mese=10")
        assertEquals(HttpStatusCode.OK, exportResp.status)
        assertContains(exportResp.headers[HttpHeaders.ContentDisposition] ?: "", "finanze_2026_10.xlsx")
        val xlsxBytes = exportResp.bodyAsBytes()
        assertEquals('P'.code.toByte(), xlsxBytes[0])
        assertEquals('K'.code.toByte(), xlsxBytes[1])
        val entryNames = mutableListOf<String>()
        var sheet2Xml = ""
        java.util.zip.ZipInputStream(xlsxBytes.inputStream()).use { zis ->
            var entry = zis.nextEntry
            while (entry != null) {
                entryNames.add(entry.name)
                if (entry.name == "xl/worksheets/sheet2.xml") {
                    sheet2Xml = zis.readBytes().toString(Charsets.UTF_8)
                }
                entry = zis.nextEntry
            }
        }
        assertContains(entryNames, "xl/worksheets/sheet1.xml")
        assertContains(entryNames, "xl/worksheets/sheet2.xml")
        assertContains(entryNames, "xl/worksheets/sheet3.xml")
        assertContains(sheet2Xml, "Conad")
        assertContains(sheet2Xml, "iliad")
    }

    @Test
    fun `POST, PUT, calculate and summary on api balance work end-to-end`() = testApp {
        val createResp = client.post("/api/balance") {
            contentType(ContentType.Application.Json)
            setBody(
                Json.encodeToString(
                    UpsertBalanceDto(
                        data = LocalDate(2026, 10, 31),
                        categoria = CategoriaContoEnum.OBBLIGAZIONI,
                        conto = ContoEnum.POSTE_ITALIANE,
                        saldo = 5000.0,
                        note = "BTP"
                    )
                )
            )
        }
        assertEquals(HttpStatusCode.Created, createResp.status)
        val id = Json.parseToJsonElement(createResp.bodyAsText()).jsonObject["id"]!!.jsonPrimitive.content

        val putResp = client.put("/api/balance/$id") {
            contentType(ContentType.Application.Json)
            setBody(
                Json.encodeToString(
                    UpsertBalanceDto(
                        data = LocalDate(2026, 10, 31),
                        categoria = CategoriaContoEnum.OBBLIGAZIONI,
                        conto = ContoEnum.POSTE_ITALIANE,
                        saldo = 5250.0,
                        note = "BTP rivalutati"
                    )
                )
            )
        }
        assertEquals(HttpStatusCode.OK, putResp.status)
        assertContains(putResp.bodyAsText(), "5250.0")

        val calcResp = client.post("/api/balance/calculate") {
            contentType(ContentType.Application.Json)
            setBody(
                Json.encodeToString(
                    CalculateBalanceRequestDto(
                        conto = ContoEnum.UNICREDIT,
                        categoria = CategoriaContoEnum.LIQUIDITA,
                        data = LocalDate(2026, 10, 31)
                    )
                )
            )
        }
        assertEquals(HttpStatusCode.OK, calcResp.status)

        val summaryResp = client.get("/api/balance/summary")
        assertEquals(HttpStatusCode.OK, summaryResp.status)
        assertContains(summaryResp.bodyAsText(), "\"totalePatrimonio\":5250.0")

        // DELETE /api/balance/{id} removes the snapshot
        val delResp = client.delete("/api/balance/$id")
        assertEquals(HttpStatusCode.NoContent, delResp.status)
        val afterDelGet = client.get("/api/balance/$id")
        assertEquals(HttpStatusCode.NotFound, afterDelGet.status)
    }

    @Test
    fun `GET api cashflow with invalid enum query param returns 400`() = testApp {
        val resp = client.get("/api/cashflow?conto=BANCA_INESISTENTE")
        assertEquals(HttpStatusCode.BadRequest, resp.status)
    }

    @Test
    fun `default application module starts cleanly with DI and protects cashflow and balance routes`() = testApplication {
        configure()
        assertEquals(HttpStatusCode.OK, client.get("/health").status)
        assertEquals(HttpStatusCode.OK, client.get("/api/auth/status").status)
        assertEquals(HttpStatusCode.Unauthorized, client.get("/api/cashflow/enums").status)
        assertEquals(HttpStatusCode.Unauthorized, client.get("/api/cashflow").status)
        assertEquals(HttpStatusCode.Unauthorized, client.get("/api/balance/summary").status)
    }
}
