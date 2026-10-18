package dto

import kotlinx.serialization.Serializable

@Serializable
data class MealDto(
    val id: Int,
                    val name:String,
                   val description:String,
                   val kcal:Int,
                   val protein:Double,
                   val cookingTime:Int,
                   val carb:Double,
                   val fat:Double,
                   val preparation:String,
                   val ingredients:List<MealIngredientDto>,
)