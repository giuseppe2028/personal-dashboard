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
        get("/status") {
            call.respond(authService.getStatus())
        }

        post("/setup") {
            val req = call.receive<SetupRequestDto>()
            val result = authService.setupFirstAdmin(req)
            call.respond(HttpStatusCode.Created, result)
        }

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
 * Rotte di autenticazione protette (richiedono JWT valido e non revocato).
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

        /**
         * POST /api/auth/logout
         * Revoca istantaneamente lato server tutti i token emessi per l'utente.
         */
        post("/logout") {
            val principal = call.principal<JWTPrincipal>()
                ?: throw UnauthorizedException("Token non valido")
            val userId = principal.payload.getClaim("userId").asInt()
                ?: throw UnauthorizedException("Token non valido")
            authService.logoutAll(userId)
            call.respond(HttpStatusCode.OK, mapOf("status" to "logged_out"))
        }

        /**
         * POST /api/auth/change-password
         * Cambia password, revoca tutte le vecchie sessioni e restituisce un nuovo JWT.
         */
        post("/change-password") {
            val principal = call.principal<JWTPrincipal>()
                ?: throw UnauthorizedException("Token non valido")
            val userId = principal.payload.getClaim("userId").asInt()
                ?: throw UnauthorizedException("Token non valido")
            val req = call.receive<ChangePasswordRequestDto>()
            val refreshed = authService.changePassword(userId, req)
            call.respond(HttpStatusCode.OK, refreshed)
        }
    }
}
