package entity

import data.CashFlowTable
import enums.CategoriaSpesaEnum
import enums.ContoEnum
import enums.TipoMovimentoEnum
import kotlinx.datetime.LocalDate
import org.jetbrains.exposed.v1.core.dao.id.EntityID
import org.jetbrains.exposed.v1.dao.IntEntity
import org.jetbrains.exposed.v1.dao.IntEntityClass

class CashFlowEntity(id: EntityID<Int>) : IntEntity(id) {
    companion object : IntEntityClass<CashFlowEntity>(CashFlowTable)

    var data: LocalDate by CashFlowTable.data
    var conto: ContoEnum by CashFlowTable.conto
    var esercente by CashFlowTable.esercente
    var importo by CashFlowTable.importo
    var categoriaOriginale: CategoriaSpesaEnum by CashFlowTable.categoriaOriginale
    var macroCategoria: CategoriaSpesaEnum by CashFlowTable.macroCategoria
    var note: String? by CashFlowTable.note
    var tipo: TipoMovimentoEnum by CashFlowTable.tipo
    var importoAssoluto by CashFlowTable.importoAssoluto
    var anno by CashFlowTable.anno
    var mese by CashFlowTable.mese
    var externalHash: String? by CashFlowTable.externalHash
}
