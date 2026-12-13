package data

import config.AppConst
import enums.CategoriaContoEnum
import enums.ContoEnum
import org.jetbrains.exposed.v1.core.dao.id.IntIdTable
import org.jetbrains.exposed.v1.datetime.date

object BalanceTable : IntIdTable("balance") {
    val data = date("data")
    val categoria = enumerationByName("categoria", AppConst.MAX_VARCHAR_LENGTH, CategoriaContoEnum::class)
    val conto = enumerationByName("conto", AppConst.MAX_VARCHAR_LENGTH, ContoEnum::class)
    val saldo = double("saldo")
    val note = varchar("note", AppConst.MAX_VARCHAR_LENGTH).nullable()
    val anno = integer("anno")
    val mese = integer("mese")

    init {
        uniqueIndex("uq_balance_slot", conto, categoria, anno, mese)
    }
}
