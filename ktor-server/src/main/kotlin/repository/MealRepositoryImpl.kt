package repository

import data.IngredientTable
import data.MealIngredientTable
import data.MealTable
import dto.MealDto
import dto.MealIngredientInput
import entity.IngredientEntity
import entity.MealEntity
import entity.MealIngredientEntity
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.jdbc.batchInsert
import org.jetbrains.exposed.v1.jdbc.deleteWhere
import org.jetbrains.exposed.v1.jdbc.insert
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.jetbrains.exposed.v1.jdbc.update

class MealRepositoryImpl : MealRepository {
    override fun findAll(): List<MealEntity> = transaction {
         MealEntity.all().toList()
    }

    override fun findById(id: Int): MealEntity? = transaction {
        MealEntity.findById(id)
    }

    override fun findByName(name: String): MealEntity? {
        return transaction {
            MealEntity.find { MealTable.name.eq(name) }.firstOrNull()
        }
    }

    override fun save(meal: MealDto, ingredients: List<MealIngredientInput>): MealEntity = transaction {
        val mealSaved = MealTable.insert {
            it[name] = meal.name
            it[description] = meal.description
            it[kcal] = meal.kcal
            it[protein] = meal.protein
            it[carb] = meal.carb
            it[preparation] = meal.preparation
            it[cookingTime] = meal.cookingTime
            it[fat] = meal.fat
        } get MealTable.id

        ingredients.forEach { ing ->
            MealIngredientTable.insert {
                it[MealIngredientTable.meal] = mealSaved
                it[MealIngredientTable.ingredient] = ing.ingredientId
                it[MealIngredientTable.quantity] = ing.quantity
                it[MealIngredientTable.unityOfMeasure] = ing.unityOfMeasure
            }
        }

        val meal = MealEntity.findById(mealSaved) ?: throw Exception("Error in inserting meal")
        meal
    }

    override fun saveMeal(meal: MealDto): MealEntity {
        return transaction {
            val meal = MealTable.insert {
                it[name] = meal.name
                it[description] = meal.description
                it[kcal] = meal.kcal
                it[protein] = meal.protein
                it[carb] = meal.carb
                it[preparation] = meal.preparation
                it[cookingTime] = meal.cookingTime
                it[fat] = meal.fat
            } get MealTable.id
            val mealEntity = MealEntity.findById(meal) ?: throw Exception("Error in inserting meal")
            mealEntity
        }
    }

    override fun update(id: Int, meal: MealDto) = transaction {
        MealTable.update({ MealTable.id eq id }) {
            it[name] = meal.name
            it[description] = meal.description
            it[kcal] = meal.kcal
            it[protein] = meal.protein
            it[carb] = meal.carb
            it[preparation] = meal.preparation
            it[cookingTime] = meal.cookingTime
            it[fat] = meal.fat
        }
        val updatedMeal = MealEntity.findById(id) ?: throw io.ktor.server.plugins.NotFoundException("Meal not found: $id")

        // Sincronizza gli ingredienti della ricetta
        MealIngredientTable.deleteWhere { MealIngredientTable.meal eq id }
        meal.ingredients.forEach { ingDto ->
            val ingEntity = ingDto.ingredient.id.takeIf { it > 0 }?.let { IngredientEntity.findById(it) }
                ?: IngredientEntity.find { IngredientTable.name eq ingDto.ingredient.name }.firstOrNull()
                ?: IngredientEntity.new {
                    name = ingDto.ingredient.name
                    kcal = ingDto.ingredient.kcal
                    protein = ingDto.ingredient.protein
                    fat = ingDto.ingredient.fat
                    carb = ingDto.ingredient.carb
                    default = ingDto.ingredient.default
                }

            MealIngredientTable.insert {
                it[MealIngredientTable.meal] = id
                it[MealIngredientTable.ingredient] = ingEntity.id
                it[MealIngredientTable.quantity] = ingDto.quantity
                it[MealIngredientTable.unityOfMeasure] = ingDto.unityOfMeasure
            }
        }

        updatedMeal
    }

    override fun addIngredients(mealId: Int, links: List<MealIngredientEntity>) {
        if (links.isEmpty()) return

        MealIngredientTable.batchInsert(links) { link ->
            this[MealIngredientTable.meal] = mealId
            this[MealIngredientTable.ingredient] = link.ingredient.id
            this[MealIngredientTable.quantity] = link.quantity
            this[MealIngredientTable.unityOfMeasure] = link.unityOfMeasure
        }
    }

    override fun delete(id: Int): Unit = transaction {
        MealIngredientTable.deleteWhere { MealIngredientTable.meal eq id }
        MealTable.deleteWhere { MealTable.id eq id }
    }
}