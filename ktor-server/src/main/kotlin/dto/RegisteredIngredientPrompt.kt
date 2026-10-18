package dto

import kotlinx.serialization.Serializable

@Serializable
data class RegisteredIngredientPrompt(
    val id: Int,
    val name: String,
    val kcal: Int,
    val protein: Double,
    val fat: Double,
    val carbs: Double
)




