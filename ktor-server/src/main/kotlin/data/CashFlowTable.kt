package data

import config.AppConst
import enums.CategoriaSpesaEnum
import enums.ContoEnum
import enums.TipoMovimentoEnum
import org.jetbrains.exposed.v1.core.dao.id.IntIdTable
import org.jetbrains.exposed.v1.core.greaterEq
import org.jetbrains.exposed.v1.datetime.date


object CashFlowTable : IntIdTable("cash_flow") {
    val data = date("data")
    val conto = enumerationByName("conto", AppConst.MAX_VARCHAR_LENGTH, ContoEnum::class)
    val esercente = varchar("esercente", AppConst.MAX_VARCHAR_LENGTH)
    val importo = double("importo")
    val categoriaOriginale = enumerationByName("categoria_originale", AppConst.MAX_VARCHAR_LENGTH, CategoriaSpesaEnum::class)
    val macroCategoria = enumerationByName("macro_categoria", AppConst.MAX_VARCHAR_LENGTH, CategoriaSpesaEnum::class)
    val note = varchar("note", AppConst.MAX_VARCHAR_LENGTH).nullable()
    val tipo = enumerationByName("tipo", AppConst.MAX_VARCHAR_LENGTH, TipoMovimentoEnum::class)

    val importoAssoluto = double("importo_assoluto").check { it greaterEq 0.0 }
    val anno = integer("anno")
    val mese = integer("mese")
    val externalHash = varchar("external_hash", 64).nullable().uniqueIndex()
}
