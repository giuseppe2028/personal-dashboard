package config

import com.auth0.jwt.JWT
import com.auth0.jwt.JWTVerifier
import com.auth0.jwt.algorithms.Algorithm
import io.ktor.http.HttpStatusCode
import io.ktor.server.application.Application
import io.ktor.server.application.install
import io.ktor.server.auth.Authentication
import io.ktor.server.auth.jwt.JWTPrincipal
import io.ktor.server.auth.jwt.jwt
import io.ktor.server.response.respond
import repository.UserRepository
import java.util.Date

const val JWT_AUTH_NAME = "auth-jwt"

data class JwtConfig(
    val secret: String,
    val issuer: String = "personal-assistant",
    val audience: String = "personal-assistant-users",
    val realm: String = "personal-assistant",
    val validityMs: Long = 14L * 24 * 60 * 60 * 1000 // 14 giorni
) {
    private val algorithm: Algorithm = Algorithm.HMAC256(secret)

    fun verifier(): JWTVerifier = JWT
        .require(algorithm)
        .withAudience(audience)
        .withIssuer(issuer)
        .build()

    fun generateToken(userId: Int, username: String, tokenVersion: Int): String {
        val now = System.currentTimeMillis()
        return JWT.create()
            .withAudience(audience)
            .withIssuer(issuer)
            .withSubject(userId.toString())
            .withClaim("userId", userId)
            .withClaim("username", username)
            .withClaim("tv", tokenVersion)
            .withIssuedAt(Date(now))
            .withExpiresAt(Date(now + validityMs))
            .sign(algorithm)
    }
}

fun Application.configureAuth(jwtConfig: JwtConfig, userRepository: UserRepository) {
    install(Authentication) {
        jwt(JWT_AUTH_NAME) {
            realm = jwtConfig.realm
            verifier(jwtConfig.verifier())
            validate { credential ->
                val userId = credential.payload.getClaim("userId").asInt()
                val username = credential.payload.getClaim("username").asString()
                val tokenVersion = credential.payload.getClaim("tv").asInt()

                if (userId == null || username.isNullOrBlank() || tokenVersion == null) {
                    return@validate null
                }

                // Verifica server-side della versione token (consente revoca immediata su logout/cambio password)
                val currentVersion = runCatching { userRepository.getTokenVersion(userId) }.getOrNull()
                if (currentVersion != null && currentVersion == tokenVersion) {
                    JWTPrincipal(credential.payload)
                } else {
                    null
                }
            }
            challenge { _, _ ->
                call.respond(
                    HttpStatusCode.Unauthorized,
                    mapOf("error" to "Sessione scaduta o revocata. Effettua nuovamente l'accesso.")
                )
            }
        }
    }
}
