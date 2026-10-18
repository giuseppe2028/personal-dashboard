package data

import config.AppConst
import org.jetbrains.exposed.v1.core.dao.id.IntIdTable

object MealIngredientTable: IntIdTable("meal_ingredient") {
    val quantity = double("quantity")
    val unityOfMeasure = varchar("unity_of_measure", AppConst.MAX_VARCHAR_LENGTH)
    val ingredient = reference("ingredient", IngredientTable)
    val meal = reference("meal", MealTable)
}