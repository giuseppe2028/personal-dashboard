package entity

import data.ShoppingIngredientTable
import org.jetbrains.exposed.v1.core.dao.id.EntityID
import org.jetbrains.exposed.v1.dao.IntEntity
import org.jetbrains.exposed.v1.dao.IntEntityClass

class ShoppingIngredientEntity(id: EntityID<Int>) : IntEntity(id) {
    companion object : IntEntityClass<ShoppingIngredientEntity>(ShoppingIngredientTable)

    val quantity by ShoppingIngredientTable.quantity
    val unityOfMeasure by ShoppingIngredientTable.unityOfMeasure
    val default by ShoppingIngredientTable.default
    val checked by ShoppingIngredientTable.checked
    val ingredient by IngredientEntity referrersOn ShoppingIngredientTable.ingredient
    val shopping by ShoppingEntity referrersOn ShoppingIngredientTable.shopping
}