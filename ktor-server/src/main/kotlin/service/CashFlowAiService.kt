package service

import Exception.ExternalServiceError
import config.AppConst.Companion.CASH_FLOW_GEMINI_MESSAGE
import connector.GeminiConnector
import dto.ChatMessage
import enums.CategoriaSpesaEnum
import kotlinx.serialization.SerializationException
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.jsonPrimitive
import org.slf4j.LoggerFactory

interface CashFlowClassifier {
    suspend fun classify(descriptions: List<String>): Map<String, CategoriaSpesaEnum>
}

/**
 * Servizio AI dedicato alla classificazione delle transazioni bancarie.
 *
 * Invia le descrizioni a Gemini (via OpenRouter) suddividendole in chunk
 * per evitare di superare i limiti di output del modello su CSV molto grandi.
 */
class CashFlowAiService(
    private val connector: GeminiConnector,
    private val chunkSize: Int = DEFAULT_CHUNK_SIZE
) : CashFlowClassifier {

    companion object {
        const val DEFAULT_CHUNK_SIZE = 50
    }

    private val logger = LoggerFactory.getLogger(CashFlowAiService::class.java)

    private val json = Json {
        ignoreUnknownKeys = true
        isLenient = true
    }

    /**
     * Classifica una lista di descrizioni di transazioni in batch di dimensione [chunkSize].
     *
     * @param descriptions lista di stringhe (esercenti / descrizioni dal CSV)
     * @return mappa descrizione → categoria; le descrizioni non classificate
     *         vengono mappate ad [CategoriaSpesaEnum.ALTRO]
     */
    override suspend fun classify(descriptions: List<String>): Map<String, CategoriaSpesaEnum> {
        val unique = descriptions.distinct()
        if (unique.isEmpty()) return emptyMap()

        val chunks = unique.chunked(chunkSize.coerceAtLeast(1))
        logger.info(
            "Classifying {} unique descriptions across {} batch(es) (chunkSize={})",
            unique.size,
            chunks.size,
            chunkSize
        )

        val merged = mutableMapOf<String, CategoriaSpesaEnum>()
        chunks.forEachIndexed { index, chunk ->
            logger.info("Sending batch {}/{} ({} descriptions) to Gemini", index + 1, chunks.size, chunk.size)
            merged.putAll(classifyChunk(chunk))
        }

        return merged
    }

    private suspend fun classifyChunk(descriptions: List<String>): Map<String, CategoriaSpesaEnum> {
        // Sanitizza le descrizioni per prevenire prompt injection (niente newline/control chars, formato JSON rigido)
        val sanitizedToOriginal = linkedMapOf<String, MutableList<String>>()
        descriptions.forEach { orig ->
            val safe = sanitizeForPrompt(orig)
            sanitizedToOriginal.getOrPut(safe) { mutableListOf() }.add(orig)
        }

        val safeList = sanitizedToOriginal.keys.toList()
        val userPayload = json.encodeToString(safeList)

        val messages = listOf(
            ChatMessage(role = "system", content = CASH_FLOW_GEMINI_MESSAGE),
            ChatMessage(role = "user", content = userPayload)
        )

        val response = connector.interactionWithGemini(messages)

        val rawContent = response.choices.firstOrNull()?.message?.content
            ?: throw ExternalServiceError("Gemini returned no content for cash flow classification")

        logger.debug("Raw AI classification response: {}", rawContent)

        val classifiedSafe = parseResponse(rawContent, safeList)
        val result = mutableMapOf<String, CategoriaSpesaEnum>()
        sanitizedToOriginal.forEach { (safe, originals) ->
            val cat = classifiedSafe[safe] ?: CategoriaSpesaEnum.ALTRO
            originals.forEach { orig -> result[orig] = cat }
        }
        return result
    }

    private fun sanitizeForPrompt(raw: String): String {
        return raw
            .replace(Regex("[\\r\\n\\t\\p{Cntrl}]+"), " ")
            .trim()
            .take(100)
    }

    internal fun parseResponse(
        raw: String,
        originalDescriptions: List<String>
    ): Map<String, CategoriaSpesaEnum> {
        val cleaned = raw
            .trim()
            .removePrefix("```json")
            .removePrefix("```")
            .removeSuffix("```")
            .trim()

        return try {
            val jsonObj = json.decodeFromString<JsonObject>(cleaned)
            val parsedByKey = mutableMapOf<String, CategoriaSpesaEnum>()
            val parsedByNormalizedKey = mutableMapOf<String, CategoriaSpesaEnum>()

            for ((key, value) in jsonObj) {
                val categoryStr = value.jsonPrimitive.content.trim().uppercase()
                val category = runCatching {
                    CategoriaSpesaEnum.valueOf(categoryStr)
                }.getOrElse {
                    logger.warn("Unknown category '{}' for description '{}', defaulting to ALTRO", categoryStr, key)
                    CategoriaSpesaEnum.ALTRO
                }
                parsedByKey[key] = category
                parsedByNormalizedKey[key.trim().lowercase()] = category
            }

            val result = mutableMapOf<String, CategoriaSpesaEnum>()
            originalDescriptions.forEach { desc ->
                val matched = parsedByKey[desc] ?: parsedByNormalizedKey[desc.trim().lowercase()]
                if (matched != null) {
                    result[desc] = matched
                } else {
                    logger.warn("No category returned for '{}', defaulting to ALTRO", desc)
                    result[desc] = CategoriaSpesaEnum.ALTRO
                }
            }

            result
        } catch (e: SerializationException) {
            logger.error("Failed to parse AI classification response: {}", e.message)
            originalDescriptions.associateWith { CategoriaSpesaEnum.ALTRO }
        }
    }
}
