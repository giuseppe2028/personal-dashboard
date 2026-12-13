package com.kotlin

import config.JWT_AUTH_NAME
import config.JwtConfig
import config.configureAuth
import config.configureSecurity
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

    private fun testApp(
        forceHttps: Boolean = false,
        requiredSetupToken: String? = null,
        block: suspend ApplicationTestBuilder.() -> Unit
    ) = testApplication {
        application {
            configureSerialization()
            configureStatusPages()
            configureSecurity(forceHttps = forceHttps, enableRateLimiting = true)

            val userRepository = UserRepository()
            configureAuth(testJwtConfig, userRepository)

            val authService = AuthService(
                userRepository = userRepository,
                jwtConfig = testJwtConfig,
                bcryptRounds = 4,
                requiredSetupToken = requiredSetupToken
            )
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
    fun `protected routes reject missing or invalid token and emit OWASP security headers`() = testApp {
        val resp = client.get("/api/cashflow/enums")
        assertEquals(HttpStatusCode.Unauthorized, resp.status)
        assertEquals("nosniff", resp.headers["X-Content-Type-Options"])
        assertEquals("DENY", resp.headers["X-Frame-Options"])
        assertEquals("no-referrer", resp.headers["Referrer-Policy"])
        assertContains(resp.headers["Strict-Transport-Security"] ?: "", "max-age=31536000")
        assertContains(resp.headers[HttpHeaders.CacheControl] ?: "", "no-store")

        val badTokenResp = client.get("/api/cashflow/enums") {
            header(HttpHeaders.Authorization, "Bearer invalid.jwt.token")
        }
        assertEquals(HttpStatusCode.Unauthorized, badTokenResp.status)
    }

    @Test
    fun `forceHttps blocks plain HTTP behind reverse proxy and allows HTTPS`() = testApp(forceHttps = true) {
        val httpResp = client.get("/api/auth/status") {
            header("X-Forwarded-Proto", "http")
        }
        assertEquals(HttpStatusCode.UpgradeRequired, httpResp.status)

        val httpsResp = client.get("/api/auth/status") {
            header("X-Forwarded-Proto", "https")
        }
        assertEquals(HttpStatusCode.OK, httpsResp.status)
    }

    @Test
    fun `setup enforces strong password policy, blocks second setup, and issues revocable JWT`() = testApp {
        // Weak password (< 10 chars or no digits) rejected with 422
        val weakResp = client.post("/api/auth/setup") {
            contentType(ContentType.Application.Json)
            setBody(Json.encodeToString(SetupRequestDto("giuseppe", "onlyletters")))
        }
        assertEquals(HttpStatusCode.UnprocessableEntity, weakResp.status)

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

        // Second setup attempt blocked with 403 Forbidden
        val secondSetup = client.post("/api/auth/setup") {
            contentType(ContentType.Application.Json)
            setBody(Json.encodeToString(SetupRequestDto("attacker", "AttackPass123!")))
        }
        assertEquals(HttpStatusCode.Forbidden, secondSetup.status)

        // Token works before logout
        val meResp = client.get("/api/auth/me") {
            header(HttpHeaders.Authorization, "Bearer $token")
        }
        assertEquals(HttpStatusCode.OK, meResp.status)
        assertContains(meResp.bodyAsText(), "Giuseppe Barone")

        // Server-side logout immediately revokes token
        val logoutResp = client.post("/api/auth/logout") {
            header(HttpHeaders.Authorization, "Bearer $token")
        }
        assertEquals(HttpStatusCode.OK, logoutResp.status)

        val afterLogout = client.get("/api/auth/me") {
            header(HttpHeaders.Authorization, "Bearer $token")
        }
        assertEquals(HttpStatusCode.Unauthorized, afterLogout.status)
    }

    @Test
    fun `change-password revokes old tokens, issues fresh token, and login enforces rate limit`() = testApp {
        client.post("/api/auth/setup") {
            contentType(ContentType.Application.Json)
            setBody(Json.encodeToString(SetupRequestDto("giuseppe", "InitialPass123!", "Giuseppe")))
        }

        val loginOk = client.post("/api/auth/login") {
            contentType(ContentType.Application.Json)
            setBody(Json.encodeToString(LoginRequestDto("giuseppe", "InitialPass123!")))
        }
        assertEquals(HttpStatusCode.OK, loginOk.status)
        val oldToken = Json.parseToJsonElement(loginOk.bodyAsText())
            .jsonObject["token"]!!.jsonPrimitive.content

        // Change password returns a fresh token and revokes the old one
        val changeResp = client.post("/api/auth/change-password") {
            header(HttpHeaders.Authorization, "Bearer $oldToken")
            contentType(ContentType.Application.Json)
            setBody(Json.encodeToString(ChangePasswordRequestDto("InitialPass123!", "NewStrongPass456!")))
        }
        assertEquals(HttpStatusCode.OK, changeResp.status)
        val newToken = Json.parseToJsonElement(changeResp.bodyAsText())
            .jsonObject["token"]!!.jsonPrimitive.content

        // Old token is now rejected
        assertEquals(
            HttpStatusCode.Unauthorized,
            client.get("/api/auth/me") { header(HttpHeaders.Authorization, "Bearer $oldToken") }.status
        )
        // Fresh token works
        assertEquals(
            HttpStatusCode.OK,
            client.get("/api/auth/me") { header(HttpHeaders.Authorization, "Bearer $newToken") }.status
        )

        // 5 failed login attempts trigger 429 Too Many Requests on 6th attempt
        repeat(5) {
            val bad = client.post("/api/auth/login") {
                contentType(ContentType.Application.Json)
                setBody(Json.encodeToString(LoginRequestDto("giuseppe", "WrongPassword123!")))
            }
            assertEquals(HttpStatusCode.Unauthorized, bad.status)
        }
        val throttled = client.post("/api/auth/login") {
            contentType(ContentType.Application.Json)
            setBody(Json.encodeToString(LoginRequestDto("giuseppe", "NewStrongPass456!")))
        }
        assertEquals(HttpStatusCode.TooManyRequests, throttled.status)
    }

    @Test
    fun `spoofed X-Forwarded-For first IP cannot bypass login rate limit`() = testApp {
        client.post("/api/auth/setup") {
            contentType(ContentType.Application.Json)
            setBody(Json.encodeToString(SetupRequestDto("giuseppe", "StrongPass123!", "Giuseppe")))
        }

        // Client falsifica il primo elemento di X-Forwarded-For ad ogni tentativo, ma il proxy appende sempre 203.0.113.10
        repeat(5) { attempt ->
            val bad = client.post("/api/auth/login") {
                header("X-Forwarded-For", "198.51.100.$attempt, 203.0.113.10")
                contentType(ContentType.Application.Json)
                setBody(Json.encodeToString(LoginRequestDto("giuseppe", "WrongPassword123!")))
            }
            assertEquals(HttpStatusCode.Unauthorized, bad.status)
        }

        val blocked = client.post("/api/auth/login") {
            header("X-Forwarded-For", "198.51.100.99, 203.0.113.10")
            contentType(ContentType.Application.Json)
            setBody(Json.encodeToString(LoginRequestDto("giuseppe", "StrongPass123!")))
        }
        assertEquals(HttpStatusCode.TooManyRequests, blocked.status)
    }

    @Test
    fun `setupToken blocks unauthorized first-time setup when configured`() = testApp(requiredSetupToken = "secret-bootstrap-999") {
        val rejected = client.post("/api/auth/setup") {
            contentType(ContentType.Application.Json)
            setBody(Json.encodeToString(SetupRequestDto("attacker", "StrongPass123!", setupToken = "wrong")))
        }
        assertEquals(HttpStatusCode.Forbidden, rejected.status)

        val accepted = client.post("/api/auth/setup") {
            contentType(ContentType.Application.Json)
            setBody(Json.encodeToString(SetupRequestDto("giuseppe", "StrongPass123!", setupToken = "secret-bootstrap-999")))
        }
        assertEquals(HttpStatusCode.Created, accepted.status)
    }
}
