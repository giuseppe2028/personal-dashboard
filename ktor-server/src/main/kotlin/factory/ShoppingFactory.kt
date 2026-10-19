package factory

import dto.ShoppingDto
import dto.ShoppingIngredientDto
import entity.ShoppingEntity
import entity.ShoppingIngredientEntity

fun ShoppingEntity.toDto(): ShoppingDto = ShoppingDto(
    id = id.value,
    name = name,
    items = shoppingIngredients.map { it.toDto() },
)

fun ShoppingIngredientEntity.toDto(): ShoppingIngredientDto = ShoppingIngredientDto(
    id = id.value,
    ingredient = ingredient.toDto(),
    quantity = quantity,
    unityOfMeasure = unityOfMeasure,
    default = default,
    checked = checked,
)
