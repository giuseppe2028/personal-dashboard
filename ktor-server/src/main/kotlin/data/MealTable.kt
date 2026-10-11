package data

import config.AppConst
import org.jetbrains.exposed.v1.core.charLength
import org.jetbrains.exposed.v1.core.dao.id.IntIdTable
import org.jetbrains.exposed.v1.core.greaterEq

object MealTable : IntIdTable("meal") {
    val name = varchar("name", AppConst.MAX_VARCHAR_LENGTH)
    val description = varchar(
        "description",
        AppConst.MAX_VARCHAR_LENGTH
    ).check { it.charLength() greaterEq 10 }
    val protein = integer("protein").check { it greaterEq 0 }
    val kcal = integer("kcal").check { it greaterEq 0 }
    val fat = integer("fat").check { it greaterEq 0 }
    val carb = integer("carb").check { it greaterEq 0 }
    val preparation = varchar("preparationdefault", AppConst.MAX_VARCHAR_LENGTH)
    val cookingTime = integer("cookingTime")
}