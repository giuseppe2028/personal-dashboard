package connector

import Exception.ExternalServiceError
import config.AiConfig
import dto.ChatMessage
import io.ktor.client.HttpClient
import io.ktor.client.engine.cio.CIO
import io.ktor.client.plugins.HttpTimeout
import io.ktor.client.plugins.contentnegotiation.ContentNegotiation
import io.ktor.client.request.post
import io.ktor.client.request.header
import io.ktor.client.request.setBody
import io.ktor.client.statement.bodyAsText
import io.ktor.http.ContentType
import io.ktor.http.HttpHeaders
import io.ktor.http.contentType
import io.ktor.serialization.kotlinx.json.json
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import org.slf4j.LoggerFactory


@Serializable
private data class ChatCompletionRequest(
    val model: String,
    val messages: List<ChatMessage>
)

@Serializable
data class ChatCompletionChoice(
    val index: Int? = null,
    val message: ChatMessage? = null,
    val finishReason: String? = null
)

@Serializable
data class ChatCompletionResponse(
    val choices: List<ChatCompletionChoice> = emptyList()
)



private val logger = LoggerFactory.getLogger(GeminiConnector::class.java)

class GeminiConnector(private val aiConfig: AiConfig) {

    private val json = Json {
        ignoreUnknownKeys = true
        isLenient = false
    }

    private val client = HttpClient(CIO) {
        install(HttpTimeout) {
            requestTimeoutMillis = 45_000
            connectTimeoutMillis = 10_000
            socketTimeoutMillis = 45_000
        }
        install(ContentNegotiation) {
            json(json)
        }
    }

    suspend fun interactionWithGemini(
        messages: List<ChatMessage>
    ): ChatCompletionResponse {
        try {
            logger.debug(
                "Sending chat request to Gemini: model=${aiConfig.model}, " +
                        "messageCount=${messages.size}"
            )

            val response = client.post(
                "https://openrouter.ai/api/v1/chat/completions"
            ) {
                header(HttpHeaders.Authorization, "Bearer ${aiConfig.apiKey}")
                contentType(ContentType.Application.Json)

                setBody(
                    ChatCompletionRequest(
                        model = aiConfig.model,
                        messages = messages
                    )
                )
            }

            val responseBody = response.bodyAsText()

            if (response.status.value !in 200..299) {
                logger.error(
                    "OpenRouter error HTTP {} model={} body={}",
                    response.status.value,
                    aiConfig.model,
                    responseBody.take(500)
                )
                throw ExternalServiceError(
                    "OpenRouter returned HTTP ${response.status.value}"
                )
            }

            val result = json.decodeFromString<ChatCompletionResponse>(
                responseBody
            )

            if (result.choices.isEmpty()) {
                throw ExternalServiceError(
                    "Empty response received from AI model"
                )
            }

            logger.debug("Received response from Gemini API")

            return result

        } catch (error: ExternalServiceError) {
            throw error
        } catch (error: Exception) {
            logger.error(
                "Error communicating with Gemini via OpenRouter: " +
                        error.message
            )

            throw ExternalServiceError(
                "AI Service communication error: ${error.message}"
            )
        }
    }
}