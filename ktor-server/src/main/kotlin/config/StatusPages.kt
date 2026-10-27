package config

import Exception.AlreadyExistsException
import Exception.ValidationException
import io.ktor.http.*
import io.ktor.server.application.*
import io.ktor.server.plugins.NotFoundException
import io.ktor.server.plugins.statuspages.*
import io.ktor.server.request.httpMethod
import io.ktor.server.request.uri
import io.ktor.server.response.*
import org.slf4j.LoggerFactory

private val logger = LoggerFactory.getLogger("config.StatusPages")

fun Application.configureStatusPages() {
    install(StatusPages) {
        exception<AlreadyExistsException> { call, cause ->
            logger.warn("AlreadyExistsException: {}", cause.message)
            call.respond(
                HttpStatusCode.Conflict,
                mapOf("error" to (cause.message ?: "Resource already exists"))
            )
        }
        exception<NotFoundException> { call, cause ->
            logger.warn("NotFoundException: {}", cause.message)
            call.respond(
                HttpStatusCode.NotFound,
                mapOf("error" to (cause.message ?: "Resource not found"))
            )
        }
        exception<ValidationException> { call, cause ->
            logger.warn("ValidationException: {}", cause.message)
            call.respond(
                HttpStatusCode.UnprocessableEntity,
                mapOf("error" to (cause.message ?: "Validation error"))
            )
        }
        exception<Throwable> { call, cause ->
            val method = call.request.httpMethod.value
            val path   = call.request.uri
            logger.error("Unhandled exception on {} {}: {}", method, path, cause.message, cause)
            call.respond(
                HttpStatusCode.InternalServerError,
                mapOf("error" to "Internal server error")
            )
        }
    }
}