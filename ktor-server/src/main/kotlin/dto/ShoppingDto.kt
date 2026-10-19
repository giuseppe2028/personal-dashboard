package dto

import kotlinx.serialization.Serializable

@Serializable
data class ShoppingDto(
    val id: Int,
    val name: String,
    val items: List<ShoppingIngredientDto>,
)
