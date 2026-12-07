package repository

import dto.GeneratedIngredient
import dto.IngredientDto
import dto.UpdateIngredientDto
import entity.IngredientEntity

interface IngredientRepository {
    fun findAll(): List<IngredientEntity>
    fun findById(id: Int): IngredientEntity?
    fun save(ingredient: IngredientDto): IngredientEntity
    fun update(id: Int, ingredient: IngredientDto): IngredientEntity?
    fun updatePartial(id: Int, patch: UpdateIngredientDto): IngredientEntity?
    fun delete(id: Int): Int
    fun findByName(name: String): IngredientEntity?
    fun findIngredientInList(ingredientNames: List<String>): List<IngredientEntity>
    fun saveAll(ingredients: List<GeneratedIngredient>): List<IngredientEntity>
}
