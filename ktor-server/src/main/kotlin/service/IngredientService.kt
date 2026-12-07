package service

import dto.IngredientDto
import dto.UpdateIngredientDto

interface IngredientService {
    fun getAllIngredients(): List<IngredientDto>
    fun getIngredientById(id: Int): IngredientDto
    fun createIngredient(dto: IngredientDto): IngredientDto
    fun updateIngredient(id: Int, dto: IngredientDto): IngredientDto
    fun updateIngredientPartial(id: Int, patch: UpdateIngredientDto): IngredientDto
    fun deleteIngredient(id: Int): Boolean
}
