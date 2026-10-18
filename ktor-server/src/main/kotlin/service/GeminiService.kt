package service

import Exception.ExternalServiceError
import config.AppConst.Companion.INSERTMEALGEMINIMESSAGE
import connector.GeminiConnector
import dto.ChatMessage
import dto.GeneratedMealResponse
import kotlinx.serialization.SerializationException
import kotlinx.serialization.json.Json
import org.slf4j.LoggerFactory

class GeminiService(private val connector: GeminiConnector) {

    private val logger = LoggerFactory.getLogger(GeminiService::class.java)

    private val json = Json {
        ignoreUnknownKeys = true
        isLenient = true
    }

    suspend fun interactWithGemini(payload: String): GeneratedMealResponse {
        val messages = listOf(
            ChatMessage(role = "system", content = INSERTMEALGEMINIMESSAGE),
            ChatMessage(role = "user", content = payload)
        )

        logger.info("Requesting meal generation from Gemini AI service")
        val response = connector.interactionWithGemini(messages)

        val content = response.choices.firstOrNull()?.message?.content
            ?: throw ExternalServiceError("Gemini returned no message content")

        logger.debug("Raw content from Gemini: {}", content)
        return fromStringToJson(content)
    }

    private fun fromStringToJson(raw: String): GeneratedMealResponse {
        val cleaned = raw
            .trim()
            .removePrefix("```json")
            .removePrefix("```")
            .removeSuffix("```")
            .trim()

        return try {
            json.decodeFromString<GeneratedMealResponse>(cleaned)
        } catch (e: SerializationException) {
            logger.error(e.message, e)
            throw ExternalServiceError("Invalid JSON returned by Gemini: ${e.message}")
        }
    }
}