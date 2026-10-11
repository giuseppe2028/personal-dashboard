package repository

import dto.IngredientDto
import entity.IngredientEntity

interface IngredientRepository {
    fun findAll(): List<IngredientEntity>
    fun findById(id: Int): IngredientEntity?
    fun save(ingredient: IngredientEntity): IngredientEntity
    fun update(id: Int, ingredient: IngredientEntity): IngredientEntity?
    fun delete(id: Int): Int
    fun findByName(name: String): IngredientEntity?
}