package factory

import dto.IngredientDto
import entity.IngredientEntity
import org.jetbrains.exposed.v1.core.dao.id.EntityID
import org.jetbrains.exposed.v1.jdbc.transactions.transaction

object IngredientFactory {
    fun fromEntity(entity: IngredientEntity): IngredientDto = IngredientDto(
        entity.name,
        entity.kcal,
        entity.fat,
        entity.carb,
        entity.protein,
        entity.default
    )

    fun fromDto(dto: IngredientDto): IngredientEntity = transaction {
        IngredientEntity.new {
            name = dto.name
            kcal = dto.kcal
            protein = dto.protein
            fat = dto.fat
            carb = dto.carb
            default = dto.default
        }
    }
}