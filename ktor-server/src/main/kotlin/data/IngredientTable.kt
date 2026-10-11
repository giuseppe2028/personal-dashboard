package data

import config.AppConst
import org.jetbrains.exposed.v1.core.dao.id.IntIdTable
import org.jetbrains.exposed.v1.core.greaterEq


object IngredientTable : IntIdTable("ingredient") {
    val name = varchar("name", AppConst.MAX_VARCHAR_LENGTH)
    val kcal = integer("kcal").check { it greaterEq 0 }
    val protein = double("protein").check { it greaterEq 0.0 }
    val fat = double("fat").check { it greaterEq 0.0 }
    val carb = double("carb").check { it greaterEq 0.0 }
    val default = bool("default").default(false)
}