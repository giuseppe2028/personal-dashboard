package entity

import data.ShoppingIngredientTable
import data.ShoppingTable
import org.jetbrains.exposed.v1.core.dao.id.EntityID
import org.jetbrains.exposed.v1.dao.IntEntity
import org.jetbrains.exposed.v1.dao.IntEntityClass


class ShoppingEntity(id: EntityID<Int>) : IntEntity(id) {
    companion object : IntEntityClass<ShoppingEntity>(ShoppingTable)

    var name by ShoppingTable.name
    val shoppingIngredients by ShoppingIngredientEntity referrersOn ShoppingIngredientTable.shopping

    override fun toString(): String {
        return "ShoppingEntity(id=${id.value}, name='$name')"
    }
}