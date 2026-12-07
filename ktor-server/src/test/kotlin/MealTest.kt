package com.kotlin

import data.IngredientTable
import data.MealIngredientTable
import data.MealTable
import dto.MealDto
import entity.IngredientEntity
import entity.MealEntity
import entity.MealIngredientEntity
import factory.toDto
import org.jetbrains.exposed.v1.jdbc.Database
import org.jetbrains.exposed.v1.jdbc.SchemaUtils
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import repository.MealRepositoryImpl
import java.io.File
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith

class MealTest {

    @Test
    fun `reproduce no transaction in context error`() {
        val tempFile = File.createTempFile("testdb", ".db")
        tempFile.deleteOnExit()
        val db = Database.connect("jdbc:sqlite:${tempFile.absolutePath}", "org.sqlite.JDBC")

        var mealId = 0
        transaction {
            SchemaUtils.create(IngredientTable, MealTable, MealIngredientTable)

            val ing = IngredientEntity.new {
                name = "Pasta"
                kcal = 350
                protein = 12.0
                fat = 1.5
                carb = 70.0
                default = true
            }

            val meal = MealEntity.new {
                name = "Pasta al pomodoro"
                description = "Buona ricetta per la pasta"
                kcal = 400
                protein = 13.0
                fat = 5.0
                carb = 75.0
                preparation = "Cuoci"
                cookingTime = 15
            }

            MealIngredientEntity.new {
                this.meal = meal
                this.ingredient = ing
                quantity = 100.0
                unityOfMeasure = "g"
            }

            mealId = meal.id.value
        }

        val repo = MealRepositoryImpl()
        val retrievedMeal = repo.findById(mealId)!!

        // Calling toDto() outside transaction fails!
        val ex = assertFailsWith<IllegalStateException> {
            retrievedMeal.toDto()
        }
        assertEquals("No transaction in context, and data.MealIngredientTable.meal not in entity cache.", ex.message)

        // Calling toDto() inside transaction succeeds!
        val dto = transaction {
            retrievedMeal.toDto()
        }
        assertEquals("Pasta al pomodoro", dto.name)
        assertEquals(1, dto.ingredients.size)
        assertEquals("Pasta", dto.ingredients[0].ingredient.name)
    }

    @Test
    fun `test meal service getMealById and getAllMeals without no transaction in context error`() {
        val tempFile = File.createTempFile("testdb2", ".db")
        tempFile.deleteOnExit()
        Database.connect("jdbc:sqlite:${tempFile.absolutePath}", "org.sqlite.JDBC")

        var mealId = 0
        transaction {
            SchemaUtils.create(IngredientTable, MealTable, MealIngredientTable)

            val ing = IngredientEntity.new {
                name = "Riso"
                kcal = 130
                protein = 2.7
                fat = 0.3
                carb = 28.0
                default = true
            }

            val meal = MealEntity.new {
                name = "Risotto ai funghi"
                description = "Ottimo risotto ai funghi"
                kcal = 350
                protein = 8.0
                fat = 10.0
                carb = 55.0
                preparation = "Tosta il riso e aggiungi brodo"
                cookingTime = 20
            }

            MealIngredientEntity.new {
                this.meal = meal
                this.ingredient = ing
                quantity = 80.0
                unityOfMeasure = "g"
            }

            mealId = meal.id.value
        }

        val mealRepo = MealRepositoryImpl()
        val ingRepo = repository.IngredientRepositoryImpl()
        val geminiService = service.GeminiService(connector.GeminiConnector(config.AiConfig("dummy", "dummy")))
        val mealService = service.MealServiceImpl(mealRepo, ingRepo, geminiService)

        // Calling getMealById should succeed and not throw No transaction in context
        val mealDto = mealService.getMealById(mealId)
        assertEquals("Risotto ai funghi", mealDto.name)
        assertEquals(1, mealDto.ingredients.size)
        assertEquals("Riso", mealDto.ingredients[0].ingredient.name)

        // Calling getAllMeals should also succeed
        val allMeals = mealService.getAllMeals()
        assertEquals(1, allMeals.size)
        assertEquals(1, allMeals[0].ingredients.size)
    }
}
