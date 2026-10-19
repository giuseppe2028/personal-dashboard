package entity

import data.ShoppingIngredientTable
import org.jetbrains.exposed.v1.core.dao.id.EntityID
import org.jetbrains.exposed.v1.dao.IntEntity
import org.jetbrains.exposed.v1.dao.IntEntityClass

class ShoppingIngredientEntity(id: EntityID<Int>) : IntEntity(id) {
    companion object : IntEntityClass<ShoppingIngredientEntity>(ShoppingIngredientTable)

    var quantity by ShoppingIngredientTable.quantity
    var unityOfMeasure by ShoppingIngredientTable.unityOfMeasure
    var default by ShoppingIngredientTable.default
    var checked by ShoppingIngredientTable.checked
    var ingredient by IngredientEntity referencedOn ShoppingIngredientTable.ingredient
    var shopping by ShoppingEntity referencedOn ShoppingIngredientTable.shopping
}