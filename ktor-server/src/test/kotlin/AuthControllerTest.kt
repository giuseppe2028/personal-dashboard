package com.kotlin

import config.JWT_AUTH_NAME
import config.JwtConfig
import config.configureAuth
import config.configureStatusPages
import controller.authProtectedRoutes
import controller.authPublicRoutes
import controller.cashFlowRoutes
import dto.ChangePasswordRequestDto
import dto.LoginRequestDto
import dto.SetupRequestDto
import io.ktor.client.request.get
import io.ktor.client.request.header
import io.ktor.client.request.post
import io.ktor.client.request.setBody
import io.ktor.client.statement.bodyAsText
import io.ktor.http.ContentType
import io.ktor.http.HttpHeaders
import io.ktor.http.HttpStatusCode
import io.ktor.http.contentType
import io.ktor.server.auth.authenticate
import io.ktor.server.routing.routing
import io.ktor.server.testing.ApplicationTestBuilder
import io.ktor.server.testing.testApplication
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import repository.BalanceRepository
import repository.CashFlowRepository
import repository.UserRepository
import service.AuthService
import service.CashFlowClassifier
import service.CashFlowServiceImpl
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertContains
import kotlin.test.assertEquals

class AuthControllerTest {

    private val testJwtConfig = JwtConfig(secret = "unit-test-jwt-secret-key-32-chars-minimum")

    @BeforeTest
    fun setUp() {
        TestDb.setup()
    }

    private fun testApp(block: suspend ApplicationTestBuilder.() -> Unit) = testApplication {
        application {
            configureSerialization()
            configureStatusPages()
            configureAuth(testJwtConfig)

            val userRepository = UserRepository()
            // Cost BCrypt ridotto a 4 nei test unitari per velocità
            val authService = AuthService(userRepository, testJwtConfig, bcryptRounds = 4)
            val cashFlowService = CashFlowServiceImpl(
                aiClassifier = object : CashFlowClassifier {
                    override suspend fun classify(descriptions: List<String>) = emptyMap<String, enums.CategoriaSpesaEnum>()
                },
                cashFlowRepository = CashFlowRepository(),
                balanceRepository = BalanceRepository()
            )

            routing {
                authPublicRoutes(authService)
                authenticate(JWT_AUTH_NAME) {
                    authProtectedRoutes(authService)
                    cashFlowRoutes(cashFlowService)
                }
            }
        }
        block()
    }

    @Test
    fun `protected routes reject missing or invalid token with 401`() = testApp {
        assertEquals(HttpStatusCode.Unauthorized, client.get("/api/cashflow/enums").status)
        assertEquals(HttpStatusCode.Unauthorized, client.get("/api/auth/me").status)

        val badTokenResp = client.get("/api/cashflow/enums") {
            header(HttpHeaders.Authorization, "Bearer invalid.jwt.token")
        }
        assertEquals(HttpStatusCode.Unauthorized, badTokenResp.status)
    }

    @Test
    fun `setup creates first admin once, blocks second setup, and issues working JWT`() = testApp {
        val statusBefore = client.get("/api/auth/status")
        assertEquals(HttpStatusCode.OK, statusBefore.status)
        assertContains(statusBefore.bodyAsText(), "\"initialized\":false")

        val setupResp = client.post("/api/auth/setup") {
            contentType(ContentType.Application.Json)
            setBody(
                Json.encodeToString(
                    SetupRequestDto(
                        username = "Giuseppe",
                        password = "SuperSecretPassword123!",
                        displayName = "Giuseppe Barone"
                    )
                )
            )
        }
        assertEquals(HttpStatusCode.Created, setupResp.status)
        val token = Json.parseToJsonElement(setupResp.bodyAsText())
            .jsonObject["token"]!!.jsonPrimitive.content

        val statusAfter = client.get("/api/auth/status")
        assertContains(statusAfter.bodyAsText(), "\"initialized\":true")

        // Second setup attempt must be blocked with 403 Forbidden
        val secondSetup = client.post("/api/auth/setup") {
            contentType(ContentType.Application.Json)
            setBody(Json.encodeToString(SetupRequestDto("attacker", "AttackPass123!")))
        }
        assertEquals(HttpStatusCode.Forbidden, secondSetup.status)

        // Token grants access to /api/auth/me and protected routes
        val meResp = client.get("/api/auth/me") {
            header(HttpHeaders.Authorization, "Bearer $token")
        }
        assertEquals(HttpStatusCode.OK, meResp.status)
        assertContains(meResp.bodyAsText(), "Giuseppe Barone")

        val protectedResp = client.get("/api/cashflow/enums") {
            header(HttpHeaders.Authorization, "Bearer $token")
        }
        assertEquals(HttpStatusCode.OK, protectedResp.status)
    }

    @Test
    fun `login validates password, supports change-password, and enforces rate limit`() = testApp {
        client.post("/api/auth/setup") {
            contentType(ContentType.Application.Json)
            setBody(Json.encodeToString(SetupRequestDto("giuseppe", "InitialPass123!", "Giuseppe")))
        }

        // Valid login
        val loginOk = client.post("/api/auth/login") {
            contentType(ContentType.Application.Json)
            setBody(Json.encodeToString(LoginRequestDto("giuseppe", "InitialPass123!")))
        }
        assertEquals(HttpStatusCode.OK, loginOk.status)
        val token = Json.parseToJsonElement(loginOk.bodyAsText())
            .jsonObject["token"]!!.jsonPrimitive.content

        // Change password
        val changeResp = client.post("/api/auth/change-password") {
            header(HttpHeaders.Authorization, "Bearer $token")
            contentType(ContentType.Application.Json)
            setBody(Json.encodeToString(ChangePasswordRequestDto("InitialPass123!", "NewStrongPass456!")))
        }
        assertEquals(HttpStatusCode.OK, changeResp.status)

        // New password works
        val loginNew = client.post("/api/auth/login") {
            contentType(ContentType.Application.Json)
            setBody(Json.encodeToString(LoginRequestDto("giuseppe", "NewStrongPass456!")))
        }
        assertEquals(HttpStatusCode.OK, loginNew.status)

        // 5 failed attempts trigger 429 Too Many Requests on 6th attempt
        repeat(5) {
            val bad = client.post("/api/auth/login") {
                contentType(ContentType.Application.Json)
                setBody(Json.encodeToString(LoginRequestDto("giuseppe", "WrongPassword!")))
            }
            assertEquals(HttpStatusCode.Unauthorized, bad.status)
        }
        val throttled = client.post("/api/auth/login") {
            contentType(ContentType.Application.Json)
            setBody(Json.encodeToString(LoginRequestDto("giuseppe", "NewStrongPass456!")))
        }
        assertEquals(HttpStatusCode.TooManyRequests, throttled.status)
    }
}
