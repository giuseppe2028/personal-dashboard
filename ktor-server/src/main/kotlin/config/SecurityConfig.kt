package config

import Exception.TooManyRequestsException
import io.ktor.http.HttpHeaders
import io.ktor.http.HttpStatusCode
import io.ktor.server.application.Application
import io.ktor.server.application.ApplicationCall
import io.ktor.server.application.createApplicationPlugin
import io.ktor.server.application.install
import io.ktor.server.plugins.origin
import io.ktor.server.request.httpMethod
import io.ktor.server.request.path
import io.ktor.server.response.header
import io.ktor.server.response.respond
import org.slf4j.LoggerFactory
import java.util.concurrent.ConcurrentHashMap

private val securityLogger = LoggerFactory.getLogger("config.Security")

/**
 * Estrae l'IP reale del client in modo resistente allo spoofing di `X-Forwarded-For`:
 * - Preferisce gli header impostati dal reverse proxy/edge (CF-Connecting-IP, True-Client-IP, X-Real-IP).
 * - In `X-Forwarded-For` legge l'ULTIMO elemento (aggiunto dal proxy fidato come Render),
 *   NON il primo che può essere falsificato dal client.
 */
fun extractClientIp(call: ApplicationCall): String {
    val cfIp = call.request.headers["CF-Connecting-IP"]?.trim()?.takeIf { it.isNotBlank() }
    if (cfIp != null) return cfIp

    val trueClientIp = call.request.headers["True-Client-IP"]?.trim()?.takeIf { it.isNotBlank() }
    if (trueClientIp != null) return trueClientIp

    val realIp = call.request.headers["X-Real-IP"]?.trim()?.takeIf { it.isNotBlank() }
    if (realIp != null) return realIp

    val forwardedLast = call.request.headers["X-Forwarded-For"]
        ?.split(",")
        ?.map { it.trim() }
        ?.lastOrNull { it.isNotBlank() }
    if (forwardedLast != null) return forwardedLast

    return call.request.origin.remoteHost
}

/**
 * Rate limiter in-memory sliding-window con cap massimo di chiavi per prevenire memory exhaustion (DoS).
 */
class SlidingWindowRateLimiter(
    private val maxRequests: Int,
    private val windowMs: Long,
    private val maxTrackedKeys: Int = 5_000
) {
    private val buckets = ConcurrentHashMap<String, MutableList<Long>>()

    fun allow(key: String): Pair<Boolean, Long> {
        val now = System.currentTimeMillis()
        if (buckets.size > maxTrackedKeys) {
            pruneStale(now)
        }
        val list = buckets.computeIfAbsent(key) { mutableListOf() }
        synchronized(list) {
            list.removeIf { now - it > windowMs }
            if (list.size >= maxRequests) {
                val oldest = list.firstOrNull() ?: now
                val retryAfterSec = (((oldest + windowMs) - now) / 1000L).coerceAtLeast(1L)
                return false to retryAfterSec
            }
            list.add(now)
            return true to 0L
        }
    }

    private fun pruneStale(now: Long) {
        val iter = buckets.entries.iterator()
        while (iter.hasNext()) {
            val entry = iter.next()
            synchronized(entry.value) {
                entry.value.removeIf { now - it > windowMs }
                if (entry.value.isEmpty()) {
                    iter.remove()
                }
            }
        }
        if (buckets.size > maxTrackedKeys) {
            buckets.clear()
        }
    }
}

class SecurityPluginConfig {
    var forceHttps: Boolean = false
    var enableRateLimiting: Boolean = true
}

val SecurityHardeningPlugin = createApplicationPlugin(
    name = "SecurityHardeningPlugin",
    createConfiguration = ::SecurityPluginConfig
) {
    val forceHttps = pluginConfig.forceHttps
    val enableRateLimiting = pluginConfig.enableRateLimiting

    val authLimiter = SlidingWindowRateLimiter(maxRequests = 15, windowMs = 15L * 60 * 1000)
    val aiLimiter = SlidingWindowRateLimiter(maxRequests = 15, windowMs = 10L * 60 * 1000)
    val generalLimiter = SlidingWindowRateLimiter(maxRequests = 180, windowMs = 60L * 1000)

    onCall { call ->
        val path = call.request.path()

        // 1. Security Headers OWASP su OGNI risposta
        call.response.header("X-Content-Type-Options", "nosniff")
        call.response.header("X-Frame-Options", "DENY")
        call.response.header("Referrer-Policy", "no-referrer")
        call.response.header("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()")
        call.response.header("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'")
        call.response.header("Cross-Origin-Opener-Policy", "same-origin")
        call.response.header("Cross-Origin-Resource-Policy", "cross-origin")
        call.response.header("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload")

        if (path != "/health") {
            call.response.header(HttpHeaders.CacheControl, "no-store, no-cache, must-revalidate, private")
            call.response.header(HttpHeaders.Pragma, "no-cache")
        }

        // 2. Enforce HTTPS dietro reverse proxy (Render invia X-Forwarded-Proto: https)
        if (forceHttps && path != "/health") {
            val forwardedProto = call.request.headers["X-Forwarded-Proto"]?.trim()?.lowercase()
            if (forwardedProto == "http") {
                securityLogger.warn("Blocked insecure HTTP request on path={}", path)
                call.respond(
                    HttpStatusCode.UpgradeRequired,
                    mapOf("error" to "HTTPS is required")
                )
                return@onCall
            }
        }

        // 3. Limite dimensione Content-Length (prima difesa; lo streaming CSV ha anche cap rigido in lettura)
        val contentLength = call.request.headers[HttpHeaders.ContentLength]?.toLongOrNull()
        if (contentLength != null) {
            val maxBytes = if (path == "/api/cashflow/upload") 5L * 1024 * 1024 else 256L * 1024
            if (contentLength > maxBytes) {
                securityLogger.warn("Rejected oversized payload size={} max={} path={}", contentLength, maxBytes, path)
                call.respond(
                    HttpStatusCode.PayloadTooLarge,
                    mapOf("error" to "Payload troppo grande (limite: ${maxBytes / 1024} KB)")
                )
                return@onCall
            }
        }

        // 4. Rate limiting multi-livello per IP (resistente a spoofing X-Forwarded-For)
        if (enableRateLimiting && path != "/health") {
            val clientIp = extractClientIp(call)
            val method = call.request.httpMethod.value
            val (allowed, retryAfter) = when {
                path == "/api/auth/login" || path == "/api/auth/setup" -> authLimiter.allow("auth:$clientIp")
                (path == "/api/cashflow/upload" || path == "/meals") && method == "POST" -> aiLimiter.allow("ai:$clientIp")
                else -> generalLimiter.allow("gen:$clientIp")
            }

            if (!allowed) {
                securityLogger.warn("Rate limit exceeded ip={} path={}", clientIp, path)
                call.response.header(HttpHeaders.RetryAfter, retryAfter.toString())
                throw TooManyRequestsException("Troppe richieste. Riprova tra $retryAfter secondi.")
            }
        }
    }
}

fun Application.configureSecurity(
    forceHttps: Boolean = System.getenv("FORCE_HTTPS")?.equals("true", ignoreCase = true) == true,
    enableRateLimiting: Boolean = System.getenv("DISABLE_RATE_LIMIT")?.equals("true", ignoreCase = true) != true
) {
    install(SecurityHardeningPlugin) {
        this.forceHttps = forceHttps
        this.enableRateLimiting = enableRateLimiting
    }
}
