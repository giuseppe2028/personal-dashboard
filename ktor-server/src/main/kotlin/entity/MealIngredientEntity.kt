package entity

import data.MealIngredientTable
import data.ShoppingIngredientTable
import org.jetbrains.exposed.v1.core.dao.id.EntityID
import org.jetbrains.exposed.v1.dao.IntEntity
import org.jetbrains.exposed.v1.dao.IntEntityClass

class MealIngredientEntity(id: EntityID<Int>) : IntEntity(id) {
    companion object : IntEntityClass<MealIngredientEntity>(MealIngredientTable)

    var quantity by MealIngredientTable.quantity
    var unityOfMeasure by MealIngredientTable.unityOfMeasure
    var ingredient by IngredientEntity referencedOn MealIngredientTable.ingredient
    var meal by MealEntity referencedOn MealIngredientTable.meal
}