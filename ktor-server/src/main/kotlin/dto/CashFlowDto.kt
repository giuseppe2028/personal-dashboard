package dto

import entity.CashFlowEntity
import enums.ContoEnum
import kotlinx.datetime.LocalDate
import kotlinx.serialization.Serializable

@Serializable
data class CashFlowDto(
    val id: Int,
    val data: LocalDate,
    val conto: ContoEnum,
    val esercente: String,
    val importo: Double,
    val note: String?
)

@Serializable
data class PagedResponse<T>(
    val data: List<T>,
    val totalElements: Long,
    val page: Int,
    val size: Int
)

// Extension function nell'Entity per mappare facilmente i campi
fun CashFlowEntity.toDto() = CashFlowDto(
    id = this.id.value,
    data = this.data,
    conto = this.conto,
    esercente = this.esercente,
    importo = this.importo,
    note = this.note
)
