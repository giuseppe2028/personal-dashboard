package repository

import dto.MealDto
import dto.MealIngredientInput
import entity.MealEntity
import entity.MealIngredientEntity

interface MealRepository {
    fun findAll(): List<MealEntity>
    fun findById(id: Int): MealEntity?
    fun findByName(name: String): MealEntity?
    fun save(meal: MealDto,ingredients:List<MealIngredientInput>): MealEntity
    fun saveMeal(meal: MealDto): MealEntity
    fun update(id:Int, meal: MealDto): MealEntity
    fun delete(id: Int)
    fun addIngredients(mealId: Int, links: List<MealIngredientEntity>)
}