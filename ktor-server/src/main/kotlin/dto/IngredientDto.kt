package dto

import kotlinx.serialization.Serializable

@Serializable
data class IngredientDto(
    val id: Int = 0,
    val name: String,
    val kcal: Int = 0,
    val fat: Double = 0.0,
    val carb: Double = 0.0,
    val protein: Double = 0.0,
    val default: Boolean = false
)

@Serializable
data class UpdateIngredientDto(
    val name: String? = null,
    val kcal: Int? = null,
    val fat: Double? = null,
    val carb: Double? = null,
    val protein: Double? = null,
    val default: Boolean? = null
)
