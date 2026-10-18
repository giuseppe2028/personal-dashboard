package dto

import kotlinx.serialization.Serializable


@Serializable
data class IngredientDto(val id:Int, val name: String, val kcal: Int, val fat: Double, val carb: Double, val protein: Double, val default:Boolean )
