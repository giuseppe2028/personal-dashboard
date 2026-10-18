package dto

data class MealIngredientInput(
    val ingredientId: Int,
    val quantity: Double,
    val unityOfMeasure: String
)