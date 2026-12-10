package controller

import Exception.UnauthorizedException
import dto.ChangePasswordRequestDto
import dto.LoginRequestDto
import dto.SetupRequestDto
import io.ktor.http.HttpStatusCode
import io.ktor.server.auth.jwt.JWTPrincipal
import io.ktor.server.auth.principal
import io.ktor.server.plugins.origin
import io.ktor.server.request.receive
import io.ktor.server.response.respond
import io.ktor.server.routing.Route
import io.ktor.server.routing.get
import io.ktor.server.routing.post
import io.ktor.server.routing.route
import service.AuthService

/**
 * Rotte di autenticazione pubbliche (senza JWT).
 */
fun Route.authPublicRoutes(authService: AuthService) {
    route("/api/auth") {
        /**
         * GET /api/auth/status
         * Ritorna se l'app ha già un account configurato (initialized: true/false).
         */
        get("/status") {
            call.respond(authService.getStatus())
        }

        /**
         * POST /api/auth/setup
         * Crea il primo (e unico) account amministratore. Si disabilita automaticamente dopo il primo utente.
         */
        post("/setup") {
            val req = call.receive<SetupRequestDto>()
            val result = authService.setupFirstAdmin(req)
            call.respond(HttpStatusCode.Created, result)
        }

        /**
         * POST /api/auth/login
         * Verifica username + password (BCrypt) con rate-limiting e restituisce il JWT.
         */
        post("/login") {
            val req = call.receive<LoginRequestDto>()
            val forwardedFor = call.request.headers["X-Forwarded-For"]
                ?.split(",")
                ?.firstOrNull()
                ?.trim()
                ?.takeIf { it.isNotBlank() }
            val clientKey = forwardedFor ?: call.request.origin.remoteHost
            val result = authService.login(req, clientKey)
            call.respond(HttpStatusCode.OK, result)
        }
    }
}

/**
 * Rotte di autenticazione protette (richiedono JWT valido).
 */
fun Route.authProtectedRoutes(authService: AuthService) {
    route("/api/auth") {
        get("/me") {
            val principal = call.principal<JWTPrincipal>()
                ?: throw UnauthorizedException("Token non valido")
            val userId = principal.payload.getClaim("userId").asInt()
                ?: throw UnauthorizedException("Token non valido")
            call.respond(authService.getCurrentUser(userId))
        }

        post("/change-password") {
            val principal = call.principal<JWTPrincipal>()
                ?: throw UnauthorizedException("Token non valido")
            val userId = principal.payload.getClaim("userId").asInt()
                ?: throw UnauthorizedException("Token non valido")
            val req = call.receive<ChangePasswordRequestDto>()
            authService.changePassword(userId, req)
            call.respond(HttpStatusCode.OK, mapOf("status" to "password_updated"))
        }
    }
}
