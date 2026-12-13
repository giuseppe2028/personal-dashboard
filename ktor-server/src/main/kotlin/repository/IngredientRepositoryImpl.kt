package repository

import Exception.ValidationException
import data.IngredientTable
import data.MealIngredientTable
import data.ShoppingIngredientTable
import dto.GeneratedIngredient
import dto.IngredientDto
import dto.UpdateIngredientDto
import entity.IngredientEntity
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.inList
import org.jetbrains.exposed.v1.jdbc.deleteWhere
import org.jetbrains.exposed.v1.jdbc.insert
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction

class IngredientRepositoryImpl: IngredientRepository {
    override fun findAll(): List<IngredientEntity> = transaction {
        IngredientEntity.all().toList();
    }

    override fun findById(id: Int): IngredientEntity? = transaction{
        IngredientEntity.findById(id)
    }

    override fun save(ingredient: IngredientDto):IngredientEntity =
        transaction {
            val insert = IngredientTable.insert {
                it[name] = ingredient.name
                it[kcal] = ingredient.kcal
                it[carb] = ingredient.carb
                it[protein] = ingredient.protein
                it[fat] = ingredient.fat
                it[default] = ingredient.default
            } get IngredientTable.id
            IngredientEntity.findById(insert.value)
                ?: error("Ingrediente non trovato dopo l'inserimento")
        }

    override fun update(
        id: Int,
        entity: IngredientDto
    ): IngredientEntity? = transaction {
        val ingredient = IngredientEntity.findById(id)
            ?: return@transaction null

        ingredient.name = entity.name
        ingredient.kcal = entity.kcal
        ingredient.carb = entity.carb
        ingredient.protein = entity.protein
        ingredient.fat = entity.fat
        ingredient.default = entity.default

        ingredient
    }

    override fun updatePartial(
        id: Int,
        patch: UpdateIngredientDto
    ): IngredientEntity? = transaction {
        val ingredient = IngredientEntity.findById(id)
            ?: return@transaction null

        patch.name?.takeIf { it.isNotBlank() }?.let { ingredient.name = it }
        patch.kcal?.let { ingredient.kcal = it }
        patch.carb?.let { ingredient.carb = it }
        patch.protein?.let { ingredient.protein = it }
        patch.fat?.let { ingredient.fat = it }
        patch.default?.let { ingredient.default = it }

        ingredient
    }

    override fun delete(id: Int) = transaction {
        val usedInMeals = MealIngredientTable.selectAll().where { MealIngredientTable.ingredient eq id }.count()
        val usedInShopping = ShoppingIngredientTable.selectAll().where { ShoppingIngredientTable.ingredient eq id }.count()
        if (usedInMeals > 0L || usedInShopping > 0L) {
            throw ValidationException("Impossibile eliminare l'ingrediente: è utilizzato in una ricetta o lista della spesa")
        }
        IngredientTable.deleteWhere { IngredientTable.id eq id }
    }

    override fun findByName(name: String): IngredientEntity? {
        return transaction {
            IngredientEntity.find { IngredientTable.name eq name }.firstOrNull()
        }
    }

    override fun findIngredientInList(ingredientNames: List<String>): List<IngredientEntity> {
        return transaction {
            IngredientEntity.find { IngredientTable.name inList ingredientNames }.toList()
        }
    }

    override fun saveAll(
        ingredients: List<GeneratedIngredient>
    ): List<IngredientEntity> = transaction {
        ingredients.map { dto ->
            IngredientEntity.new {
                name = dto.name
                kcal = dto.kcal
                protein = dto.protein
                fat = dto.fat
                carb = dto.carb
                default = false
            }
        }
    }

}