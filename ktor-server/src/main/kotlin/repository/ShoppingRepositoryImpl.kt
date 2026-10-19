package repository

import data.ShoppingIngredientTable
import data.ShoppingTable
import dto.CreateShoppingDto
import dto.ShoppingIngredientInput
import entity.ShoppingEntity
import entity.ShoppingIngredientEntity
import org.jetbrains.exposed.v1.core.and
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.jdbc.deleteWhere
import org.jetbrains.exposed.v1.jdbc.insert
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.jetbrains.exposed.v1.jdbc.update

class ShoppingRepositoryImpl : ShoppingRepository {

    override fun findAll(): List<ShoppingEntity> = transaction {
        ShoppingEntity.all().toList()
    }

    override fun findById(id: Int): ShoppingEntity? = transaction {
        ShoppingEntity.findById(id)
    }

    override fun save(dto: CreateShoppingDto): ShoppingEntity = transaction {
        val shoppingId = ShoppingTable.insert {
            it[name] = dto.name
        } get ShoppingTable.id

        dto.items.forEach { item ->
            ShoppingIngredientTable.insert {
                it[shopping]       = shoppingId
                it[ingredient]     = item.ingredientId
                it[quantity]       = item.quantity
                it[unityOfMeasure] = item.unityOfMeasure
                it[default]        = item.default
                it[checked]        = item.checked
            }
        }

        ShoppingEntity.findById(shoppingId) ?: error("Error creating shopping list")
    }

    override fun update(id: Int, name: String): ShoppingEntity = transaction {
        ShoppingTable.update({ ShoppingTable.id eq id }) {
            it[ShoppingTable.name] = name
        }
        ShoppingEntity.findById(id) ?: error("Shopping list not found: $id")
    }

    override fun delete(id: Int): Unit = transaction {
        ShoppingIngredientTable.deleteWhere { shopping eq id }
        ShoppingTable.deleteWhere { ShoppingTable.id eq id }
    }

    override fun addIngredient(shoppingId: Int, input: ShoppingIngredientInput): ShoppingEntity = transaction {
        ShoppingIngredientTable.insert {
            it[shopping]       = shoppingId
            it[ingredient]     = input.ingredientId
            it[quantity]       = input.quantity
            it[unityOfMeasure] = input.unityOfMeasure
            it[default]        = input.default
            it[checked]        = input.checked
        }
        ShoppingEntity.findById(shoppingId) ?: error("Shopping list not found: $shoppingId")
    }

    override fun removeIngredient(shoppingId: Int, ingredientId: Int): Unit = transaction {
        ShoppingIngredientTable.deleteWhere {
            (shopping eq shoppingId) and (ingredient eq ingredientId)
        }
    }

    override fun updateIngredient(
        shoppingId: Int,
        ingredientId: Int,
        input: ShoppingIngredientInput,
    ): ShoppingEntity = transaction {
        ShoppingIngredientTable.update({
            (ShoppingIngredientTable.shopping eq shoppingId) and
                    (ShoppingIngredientTable.ingredient eq ingredientId)
        }) {
            it[quantity]       = input.quantity
            it[unityOfMeasure] = input.unityOfMeasure
            it[default]        = input.default
            it[checked]        = input.checked
        }
        ShoppingEntity.findById(shoppingId) ?: error("Shopping list not found: $shoppingId")
    }

    override fun checkIngredient(shoppingId: Int, ingredientId: Int, checked: Boolean): ShoppingEntity = transaction {
        ShoppingIngredientTable.update({
            (ShoppingIngredientTable.shopping eq shoppingId) and
                    (ShoppingIngredientTable.ingredient eq ingredientId)
        }) {
            it[ShoppingIngredientTable.checked] = checked
        }
        ShoppingEntity.findById(shoppingId) ?: error("Shopping list not found: $shoppingId")
    }
}
