package dto

import kotlinx.serialization.Serializable

@Serializable
data class GeneratedIngredient(
    val name: String,
    val kcal: Int,
    val protein: Double,
    val fat: Double,
    val carb: Double,
    val quantity: Double? = null,
    val unit: String? = null
)