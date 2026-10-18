package entity

import data.IngredientTable
import data.MealIngredientTable
import org.jetbrains.exposed.v1.core.dao.id.EntityID
import org.jetbrains.exposed.v1.dao.IntEntity
import org.jetbrains.exposed.v1.dao.IntEntityClass


class IngredientEntity(id: EntityID<Int>) : IntEntity(id) {
    companion object : IntEntityClass<IngredientEntity>(IngredientTable)

    var name by IngredientTable.name
    var kcal by IngredientTable.kcal
    var protein by IngredientTable.protein
    var fat by IngredientTable.fat
    var carb by IngredientTable.carb
    var default by IngredientTable.default
    var meals by MealEntity via MealIngredientTable
    val mealIngredients by MealIngredientEntity referrersOn MealIngredientTable.ingredient

    override fun toString(): String {
        return "IngredientEntity(name='$name', kcal=$kcal, protein=$protein, fat=$fat, carb=$carb, default=$default)"
    }


}