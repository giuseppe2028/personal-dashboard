package dto

import kotlinx.serialization.Serializable


@Serializable
data class MealIngredientDto(val ingredient: IngredientDto, val unityOfMeasure:String, val quantity: Double )
