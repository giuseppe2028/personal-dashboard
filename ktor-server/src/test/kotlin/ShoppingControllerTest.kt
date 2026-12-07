package com.kotlin

import config.configureStatusPages
import controller.shoppingRoutes
import dto.CreateShoppingDto
import dto.ShoppingIngredientInput
import entity.IngredientEntity
import io.ktor.client.request.delete
import io.ktor.client.request.get
import io.ktor.client.request.patch
import io.ktor.client.request.post
import io.ktor.client.request.put
import io.ktor.client.request.setBody
import io.ktor.client.statement.bodyAsText
import io.ktor.http.ContentType
import io.ktor.http.HttpStatusCode
import io.ktor.http.contentType
import io.ktor.server.routing.routing
import io.ktor.server.testing.ApplicationTestBuilder
import io.ktor.server.testing.testApplication
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import repository.ShoppingRepositoryImpl
import service.ShoppingServiceImpl
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertContains
import kotlin.test.assertEquals

class ShoppingControllerTest {

    @BeforeTest
    fun setUp() {
        TestDb.setup()
    }

    private fun testApp(block: suspend ApplicationTestBuilder.() -> Unit) = testApplication {
        application {
            configureSerialization()
            configureStatusPages()
            val service = ShoppingServiceImpl(ShoppingRepositoryImpl())
            routing {
                shoppingRoutes(service)
            }
        }
        block()
    }

    private fun insertIngredient(name: String = "Mela"): Int = transaction {
        IngredientEntity.new {
            this.name = name
            kcal = 52
            protein = 0.3
            fat = 0.2
            carb = 14.0
            default = false
        }.id.value
    }

    // ── GET /shopping ─────────────────────────────────────────────────────────

    @Test
    fun `GET shopping returns 200 with empty array`() = testApp {
        val response = client.get("/shopping")
        assertEquals(HttpStatusCode.OK, response.status)
        assertContains(response.bodyAsText(), "[]")
    }

    // ── POST /shopping ────────────────────────────────────────────────────────

    @Test
    fun `POST shopping creates a list and returns 201`() = testApp {
        val body = Json.encodeToString(CreateShoppingDto("Lista HTTP"))
        val response = client.post("/shopping") {
            contentType(ContentType.Application.Json)
            setBody(body)
        }
        assertEquals(HttpStatusCode.Created, response.status)
        assertContains(response.bodyAsText(), "Lista HTTP")
    }

    @Test
    fun `POST shopping with blank name returns 422 or error`() = testApp {
        val body = Json.encodeToString(CreateShoppingDto("  "))
        val response = client.post("/shopping") {
            contentType(ContentType.Application.Json)
            setBody(body)
        }
        val code = response.status.value
        assertTrue(code >= 400, "Expected an error status, got $code")
    }

    // ── GET /shopping/{id} ────────────────────────────────────────────────────

    @Test
    fun `GET shopping by id returns 200 with correct body`() = testApp {
        val createBody = Json.encodeToString(CreateShoppingDto("Dettaglio"))
        val createResp = client.post("/shopping") {
            contentType(ContentType.Application.Json)
            setBody(createBody)
        }
        val id = Json.parseToJsonElement(createResp.bodyAsText())
            .jsonObjectOrNull?.get("id")?.toString()
            ?: error("No id in response")

        val getResp = client.get("/shopping/$id")
        assertEquals(HttpStatusCode.OK, getResp.status)
        assertContains(getResp.bodyAsText(), "Dettaglio")
    }

    @Test
    fun `GET shopping by unknown id returns non-2xx`() = testApp {
        val response = client.get("/shopping/99999")
        val code = response.status.value
        assertTrue(code >= 400, "Expected error for missing id, got $code")
    }

    @Test
    fun `GET shopping with invalid id returns 400`() = testApp {
        val response = client.get("/shopping/abc")
        assertEquals(HttpStatusCode.BadRequest, response.status)
    }

    // ── PUT /shopping/{id} ────────────────────────────────────────────────────

    @Test
    fun `PUT shopping renames the list and returns 200`() = testApp {
        val createBody = Json.encodeToString(CreateShoppingDto("Originale"))
        val createResp = client.post("/shopping") {
            contentType(ContentType.Application.Json)
            setBody(createBody)
        }
        val id = Json.parseToJsonElement(createResp.bodyAsText())
            .jsonObjectOrNull?.get("id")?.toString()
            ?: error("No id in response")

        val putResp = client.put("/shopping/$id") {
            contentType(ContentType.Application.Json)
            setBody("""{"name":"Rinominata"}""")
        }
        assertEquals(HttpStatusCode.OK, putResp.status)
        assertContains(putResp.bodyAsText(), "Rinominata")
    }

    // ── DELETE /shopping/{id} ─────────────────────────────────────────────────

    @Test
    fun `DELETE shopping returns 204`() = testApp {
        val createBody = Json.encodeToString(CreateShoppingDto("Da eliminare"))
        val createResp = client.post("/shopping") {
            contentType(ContentType.Application.Json)
            setBody(createBody)
        }
        val id = Json.parseToJsonElement(createResp.bodyAsText())
            .jsonObjectOrNull?.get("id")?.toString()
            ?: error("No id in response")

        val delResp = client.delete("/shopping/$id")
        assertEquals(HttpStatusCode.NoContent, delResp.status)

        val getResp = client.get("/shopping/$id")
        val code = getResp.status.value
        assertTrue(code >= 400, "Expected error after deletion, got $code")
    }

    // ── POST /shopping/{id}/ingredients ───────────────────────────────────────

    @Test
    fun `POST shopping ingredients adds item and returns 201`() = testApp {
        val ingId = insertIngredient("Banana")
        val createBody = Json.encodeToString(CreateShoppingDto("Lista ingredienti"))
        val createResp = client.post("/shopping") {
            contentType(ContentType.Application.Json)
            setBody(createBody)
        }
        val id = Json.parseToJsonElement(createResp.bodyAsText())
            .jsonObjectOrNull?.get("id")?.toString()
            ?: error("No id in response")

        val addBody = Json.encodeToString(ShoppingIngredientInput(ingId, 3, "pz"))
        val addResp = client.post("/shopping/$id/ingredients") {
            contentType(ContentType.Application.Json)
            setBody(addBody)
        }
        assertEquals(HttpStatusCode.Created, addResp.status)
        assertContains(addResp.bodyAsText(), "Banana")
    }

    // ── PATCH /shopping/{id}/ingredients/{ingredientId}/check ──────────────────

    @Test
    fun `PATCH check ingredient returns 200 with checked true`() = testApp {
        val ingId = insertIngredient("Uova")
        val createBody = Json.encodeToString(
            CreateShoppingDto("Lista check HTTP",
                items = listOf(ShoppingIngredientInput(ingId, 6, "pz")))
        )
        val createResp = client.post("/shopping") {
            contentType(ContentType.Application.Json)
            setBody(createBody)
        }
        val id = Json.parseToJsonElement(createResp.bodyAsText())
            .jsonObjectOrNull?.get("id")?.toString()
            ?: error("No id in response")

        val patchResp = client.patch("/shopping/$id/ingredients/$ingId/check") {
            contentType(ContentType.Application.Json)
            setBody("""{"checked":true}""")
        }
        assertEquals(HttpStatusCode.OK, patchResp.status)
        assertContains(patchResp.bodyAsText(), "\"checked\":true")
    }

    // ── DELETE /shopping/{id}/ingredients/{ingredientId} ──────────────────────

    @Test
    fun `DELETE ingredient from shopping returns 204`() = testApp {
        val ingId = insertIngredient("Caffè")
        val createBody = Json.encodeToString(
            CreateShoppingDto("Lista con caffè",
                items = listOf(ShoppingIngredientInput(ingId, 1, "pz")))
        )
        val createResp = client.post("/shopping") {
            contentType(ContentType.Application.Json)
            setBody(createBody)
        }
        val id = Json.parseToJsonElement(createResp.bodyAsText())
            .jsonObjectOrNull?.get("id")?.toString()
            ?: error("No id in response")

        val delResp = client.delete("/shopping/$id/ingredients/$ingId")
        assertEquals(HttpStatusCode.NoContent, delResp.status)
    }
}

// ── extension helpers ─────────────────────────────────────────────────────────

private fun assertTrue(condition: Boolean, message: String) {
    kotlin.test.assertTrue(condition, message)
}

private val kotlinx.serialization.json.JsonElement.jsonObjectOrNull
    get() = this as? kotlinx.serialization.json.JsonObject
