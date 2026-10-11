package repository

import data.IngredientTable
import entity.IngredientEntity
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.jdbc.deleteWhere
import org.jetbrains.exposed.v1.jdbc.insert
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.jetbrains.exposed.v1.jdbc.update

class IngredientRepositoryImpl: IngredientRepository {
    override fun findAll(): List<IngredientEntity> = transaction {
        IngredientEntity.all().toList();
    }

    override fun findById(id: Int): IngredientEntity? = transaction{
        IngredientEntity.findById(id)
    }

    override fun save(ingredient: IngredientEntity):IngredientEntity =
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
        entity: IngredientEntity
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

    override fun delete(id: Int) = transaction {
        IngredientTable.deleteWhere { IngredientTable.id eq id }
    }

    override fun findByName(name: String): IngredientEntity? {
        return transaction {
            IngredientEntity.find { IngredientTable.name eq name }.firstOrNull()
        }
    }

}