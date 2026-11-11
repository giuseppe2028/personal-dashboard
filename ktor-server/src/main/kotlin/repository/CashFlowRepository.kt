package repository

import data.CashFlowTable
import dto.CashFlowDto
import dto.PagedResponse
import dto.toDto
import entity.CashFlowEntity
import enums.ContoEnum
import enums.TipoMovimentoEnum
import org.jetbrains.exposed.v1.core.Op
import org.jetbrains.exposed.v1.core.and
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.core.like
import org.jetbrains.exposed.v1.core.lowerCase
import org.jetbrains.exposed.v1.core.or
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction

class CashFlowRepository {

    fun searchCashFlow(
        page: Int,
        size: Int,
        contoParam: ContoEnum?,
        tipoParam: TipoMovimentoEnum?,
        annoParam: Int?,
        searchQuery: String?
    ): PagedResponse<CashFlowDto> = transaction {

        // Costruiamo il predicato dinamicamente con top-level functions
        var predicate: Op<Boolean> = Op.TRUE

        contoParam?.let { predicate = predicate and (CashFlowTable.conto eq it) }
        tipoParam?.let  { predicate = predicate and (CashFlowTable.tipo  eq it) }
        annoParam?.let  { predicate = predicate and (CashFlowTable.anno  eq it) }

        searchQuery?.takeIf { it.isNotBlank() }?.let { searchStr ->
            val pattern = "%${searchStr.lowercase()}%"
            val searchPredicate =
                (CashFlowTable.esercente.lowerCase() like pattern) or
                (CashFlowTable.note.lowerCase()      like pattern)
            predicate = predicate and searchPredicate
        }

        // Totale filtrato per la paginazione
        val totalElements = CashFlowTable.selectAll()
            .where { predicate }
            .count()

        // Paginazione
        val offset = ((page - 1) * size).toLong()
        val rows = CashFlowTable.selectAll()
            .where { predicate }
            .limit(size)
            .offset(offset)

        val items = CashFlowEntity.wrapRows(rows).map { it.toDto() }

        return@transaction PagedResponse(
            data = items,
            totalElements = totalElements,
            page = page,
            size = size
        )
    }
}
