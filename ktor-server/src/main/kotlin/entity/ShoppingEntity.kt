package entity

import data.IngredientTable
import data.IngredientTable.id
import data.MealTable
import data.ShoppingTable
import org.jetbrains.exposed.v1.core.dao.id.EntityID
import org.jetbrains.exposed.v1.dao.IntEntity
import org.jetbrains.exposed.v1.dao.IntEntityClass


class ShoppingEntity(id: EntityID<Int>) : IntEntity(id) {
    companion object : IntEntityClass<ShoppingEntity>(ShoppingTable)

    var name by IngredientTable.name
    override fun toString(): String {
        return "ShoppingEntity(name='$name')"
    }


}