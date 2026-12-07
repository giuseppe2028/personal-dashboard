package config

import io.ktor.http.HttpHeaders
import io.ktor.http.HttpMethod
import io.ktor.server.application.Application
import io.ktor.server.application.install
import io.ktor.server.plugins.cors.routing.CORS
import java.net.URI

fun Application.configureCORS() {
    install(CORS) {
        // Sviluppo locale (Vite)
        allowHost("localhost:5173", schemes = listOf("http"))
        allowHost("localhost:5174", schemes = listOf("http"))
        allowHost("127.0.0.1:5173", schemes = listOf("http"))
        allowHost("127.0.0.1:5174", schemes = listOf("http"))

        // Origini di produzione configurate via env var (es. "https://mio-sito.onrender.com,mio-sito.vercel.app")
        val configuredOrigins = System.getenv("CORS_ALLOWED_ORIGINS")
            ?.split(",")
            ?.map { it.trim() }
            ?.filter { it.isNotBlank() }
            .orEmpty()

        configuredOrigins.forEach { raw ->
            val withScheme = if (raw.startsWith("http://") || raw.startsWith("https://")) raw else "https://$raw"
            runCatching {
                val uri = URI(withScheme)
                val host = uri.host ?: return@runCatching
                val hostWithPort = if (uri.port != -1) "$host:${uri.port}" else host
                val scheme = uri.scheme ?: "https"
                allowHost(hostWithPort, schemes = listOf(scheme))
            }
        }

        // Consente sottodomini *.onrender.com in produzione quando abilitato (comodo col Blueprint render.yaml)
        if (System.getenv("ALLOW_RENDER_ORIGINS")?.equals("true", ignoreCase = true) == true) {
            allowOrigins { origin ->
                origin.startsWith("https://") && origin.endsWith(".onrender.com")
            }
        }

        allowMethod(HttpMethod.Get)
        allowMethod(HttpMethod.Post)
        allowMethod(HttpMethod.Put)
        allowMethod(HttpMethod.Delete)
        allowMethod(HttpMethod.Patch)
        allowMethod(HttpMethod.Options)

        allowHeader(HttpHeaders.ContentType)
        allowHeader(HttpHeaders.Authorization)
        allowHeader(HttpHeaders.Accept)
        allowHeader("MyCustomHeader")
    }
}
