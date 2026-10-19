package dto

import kotlinx.serialization.Serializable

@Serializable
data class ShoppingIngredientDto(
    val id: Int,
    val ingredient: IngredientDto,
    val quantity: Int,
    val unityOfMeasure: String,
    val default: Boolean,
    val checked: Boolean,
)
