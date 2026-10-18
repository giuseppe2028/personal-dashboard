package entity

import data.IngredientTable
import data.IngredientTable.id
import data.MealIngredientTable
import data.MealTable
import org.jetbrains.exposed.v1.core.dao.id.EntityID
import org.jetbrains.exposed.v1.dao.IntEntity
import org.jetbrains.exposed.v1.dao.IntEntityClass


class MealEntity(id: EntityID<Int>) : IntEntity(id) {
    companion object : IntEntityClass<MealEntity>(MealTable)

    var name by MealTable.name
    var description by MealTable.description
    var kcal by MealTable.kcal
    var protein by MealTable.protein
    var fat by MealTable.fat
    var carb by MealTable.carb
    var preparation by MealTable.preparation
    var cookingTime by MealTable.cookingTime
    val mealIngredients by MealIngredientEntity referrersOn MealIngredientTable.meal

    override fun toString(): String {
        return "MealEntity(name='$name', description='$description', kcal=$kcal, protein=$protein, fat=$fat, carb=$carb, preparation='$preparation', cookingTime=$cookingTime)"
    }


}