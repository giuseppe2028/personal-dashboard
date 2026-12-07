package dto

import kotlinx.serialization.Serializable

/** Payload for creating a new shopping list. */
@Serializable
data class CreateShoppingDto(
    val name: String,
    val items: List<ShoppingIngredientInput> = emptyList(),
)

/** Input for a single ingredient to attach to a shopping list. */
@Serializable
data class ShoppingIngredientInput(
    val ingredientId: Int = 0,
    val quantity: Int,
    val unityOfMeasure: String,
    val default: Boolean = false,
    val checked: Boolean = false,
)
