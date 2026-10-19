package repository

import dto.CreateShoppingDto
import dto.ShoppingIngredientInput
import entity.ShoppingEntity

interface ShoppingRepository {
    fun findAll(): List<ShoppingEntity>
    fun findById(id: Int): ShoppingEntity?
    fun save(dto: CreateShoppingDto): ShoppingEntity
    fun update(id: Int, name: String): ShoppingEntity
    fun delete(id: Int)
    fun addIngredient(shoppingId: Int, input: ShoppingIngredientInput): ShoppingEntity
    fun removeIngredient(shoppingId: Int, ingredientId: Int)
    fun updateIngredient(shoppingId: Int, ingredientId: Int, input: ShoppingIngredientInput): ShoppingEntity
    fun checkIngredient(shoppingId: Int, ingredientId: Int, checked: Boolean): ShoppingEntity
}
