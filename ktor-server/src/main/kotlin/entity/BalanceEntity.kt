package entity

import data.BalanceTable
import enums.CategoriaContoEnum
import enums.ContoEnum
import kotlinx.datetime.LocalDate
import org.jetbrains.exposed.v1.core.dao.id.EntityID
import org.jetbrains.exposed.v1.dao.IntEntity
import org.jetbrains.exposed.v1.dao.IntEntityClass

class BalanceEntity(id: EntityID<Int>) : IntEntity(id) {
    companion object : IntEntityClass<BalanceEntity>(BalanceTable)

    var data: LocalDate by BalanceTable.data
    var categoria: CategoriaContoEnum by BalanceTable.categoria
    var conto: ContoEnum by BalanceTable.conto
    var saldo by BalanceTable.saldo
    var note: String? by BalanceTable.note
    var anno by BalanceTable.anno
    var mese by BalanceTable.mese
}
