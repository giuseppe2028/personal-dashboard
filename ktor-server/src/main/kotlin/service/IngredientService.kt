package service

import dto.IngredientDto

interface IngredientService {
    fun getAllIngredients(): List<IngredientDto>
    fun getIngredientById(id: Int): IngredientDto
    fun createIngredient(dto: IngredientDto): IngredientDto
    fun updateIngredient(id:Int,dto: IngredientDto): IngredientDto
    fun deleteIngredient(id:Int): Boolean
}