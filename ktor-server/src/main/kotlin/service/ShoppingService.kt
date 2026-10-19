package service

import dto.CreateShoppingDto
import dto.ShoppingDto
import dto.ShoppingIngredientInput

interface ShoppingService {
    fun getAllShoppingLists(): List<ShoppingDto>
    fun getShoppingById(id: Int): ShoppingDto
    fun createShopping(dto: CreateShoppingDto): ShoppingDto
    fun updateShopping(id: Int, name: String): ShoppingDto
    fun deleteShopping(id: Int)
    fun addIngredient(shoppingId: Int, input: ShoppingIngredientInput): ShoppingDto
    fun removeIngredient(shoppingId: Int, ingredientId: Int)
    fun updateIngredient(shoppingId: Int, ingredientId: Int, input: ShoppingIngredientInput): ShoppingDto
    fun checkIngredient(shoppingId: Int, ingredientId: Int, checked: Boolean): ShoppingDto
}
