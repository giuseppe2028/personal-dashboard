package config

import io.ktor.server.application.*
import io.ktor.server.plugins.calllogging.*
import io.ktor.server.request.*
import org.slf4j.MDC
import org.slf4j.event.Level
import java.util.UUID

/**
 * Configures structured request/response logging for every HTTP call.
 *
 * Each request receives a unique [requestId] stored in the MDC so that
 * every log line emitted during the same request lifecycle carries the
 * same correlation ID – both on STDOUT and in Splunk.
 */
fun Application.configureLogging() {
    install(CallLogging) {
        level = Level.INFO

        // Attach a fresh UUID to the MDC for every incoming request.
        mdc("requestId") { UUID.randomUUID().toString().takeLast(8) }

        // Log the request method + path at INFO level.
        format { call ->
            val status = call.response.status()
            val method = call.request.httpMethod.value
            val path   = call.request.path()
            val dur    = call.processingTimeMillis()
            "$method $path → ${status?.value} (${dur}ms)"
        }
    }
}
