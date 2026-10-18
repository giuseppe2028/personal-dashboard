package dto

import kotlinx.serialization.Serializable

@Serializable
data class MealPromptPayload(
    val name: String,
    val description: String = "",
    val ingredients: List<String>,
    val registeredIngredients: List<RegisteredIngredientPrompt>
)