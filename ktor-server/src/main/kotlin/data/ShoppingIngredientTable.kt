package data

import config.AppConst
import org.jetbrains.exposed.v1.core.dao.id.IntIdTable

object ShoppingIngredientTable : IntIdTable("shopping_ingredient") {
    val quantity = integer("quantity")
    val unityOfMeasure = varchar("unity_of_measure", AppConst.MAX_VARCHAR_LENGTH)
    val default = bool("default").default(false)
    val checked = bool("checked").default(false)
    val ingredient = reference("ingredient", IngredientTable)
    val shopping = reference("shopping", ShoppingIngredientTable)
}