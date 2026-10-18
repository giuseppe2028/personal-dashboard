package service

import dto.CreateMealDto
import dto.MealDto

interface MealService {
    fun getAllMeals():List<MealDto>
    fun getMealById(id:Int):MealDto
    suspend fun createMeal(mealDto: CreateMealDto): MealDto
    fun updateMeal(id:Int, mealDto: MealDto): MealDto
    fun deleteMeal(id:Int)
}