package data

import config.AppConst
import org.jetbrains.exposed.v1.core.dao.id.IntIdTable


object ShoppingTable : IntIdTable("Shopping") {
    val name = varchar("name", AppConst.MAX_VARCHAR_LENGTH)
}