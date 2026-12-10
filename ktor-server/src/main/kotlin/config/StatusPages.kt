package config

import Exception.AlreadyExistsException
import Exception.ExternalServiceError
import Exception.ForbiddenException
import Exception.TooManyRequestsException
import Exception.UnauthorizedException
import Exception.ValidationException
import io.ktor.http.*
import io.ktor.server.application.*
import io.ktor.server.plugins.BadRequestException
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
        exception<UnauthorizedException> { call, cause ->
            logger.warn("UnauthorizedException: {}", cause.message)
            call.respond(
                HttpStatusCode.Unauthorized,
                mapOf("error" to (cause.message ?: "Unauthorized"))
            )
        }
        exception<ForbiddenException> { call, cause ->
            logger.warn("ForbiddenException: {}", cause.message)
            call.respond(
                HttpStatusCode.Forbidden,
                mapOf("error" to (cause.message ?: "Forbidden"))
            )
        }
        exception<TooManyRequestsException> { call, cause ->
            logger.warn("TooManyRequestsException: {}", cause.message)
            call.respond(
                HttpStatusCode.TooManyRequests,
                mapOf("error" to (cause.message ?: "Too many requests"))
            )
        }
        exception<BadRequestException> { call, cause ->
            logger.warn("BadRequestException: {}", cause.message)
            call.respond(
                HttpStatusCode.BadRequest,
                mapOf("error" to (cause.message ?: "Invalid request payload"))
            )
        }
        exception<IllegalArgumentException> { call, cause ->
            logger.warn("IllegalArgumentException: {}", cause.message)
            call.respond(
                HttpStatusCode.BadRequest,
                mapOf("error" to (cause.message ?: "Invalid argument"))
            )
        }
        exception<ExternalServiceError> { call, cause ->
            logger.error("ExternalServiceError: {}", cause.message, cause)
            call.respond(
                HttpStatusCode.BadGateway,
                mapOf("error" to (cause.message ?: "External AI service error"))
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
