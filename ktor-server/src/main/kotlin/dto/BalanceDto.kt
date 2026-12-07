package dto

import entity.BalanceEntity
import enums.CategoriaContoEnum
import enums.ContoEnum
import kotlinx.datetime.LocalDate
import kotlinx.serialization.Serializable

@Serializable
data class BalanceDto(
    val id: Int,
    val data: LocalDate,
    val categoria: CategoriaContoEnum,
    val conto: ContoEnum,
    val saldo: Double,
    val note: String?,
    val anno: Int,
    val mese: Int
)

@Serializable
data class UpsertBalanceDto(
    val data: LocalDate,
    val categoria: CategoriaContoEnum,
    val conto: ContoEnum,
    val saldo: Double,
    val note: String? = null
)

@Serializable
data class CalculateBalanceRequestDto(
    val conto: ContoEnum,
    val categoria: CategoriaContoEnum = CategoriaContoEnum.LIQUIDITA,
    val data: LocalDate? = null,
    val note: String? = null
)

@Serializable
data class BalanceCategorySummaryDto(
    val categoria: CategoriaContoEnum,
    val totale: Double
)

@Serializable
data class BalanceTrendPointDto(
    val anno: Int,
    val mese: Int,
    val totale: Double,
    val perCategoria: Map<CategoriaContoEnum, Double>
)

@Serializable
data class BalanceSummaryDto(
    val totalePatrimonio: Double,
    val perCategoria: List<BalanceCategorySummaryDto>,
    val ultimiSaldiPerConto: List<BalanceDto>,
    val trend: List<BalanceTrendPointDto>
)

fun BalanceEntity.toDto() = BalanceDto(
    id = this.id.value,
    data = this.data,
    categoria = this.categoria,
    conto = this.conto,
    saldo = this.saldo,
    note = this.note,
    anno = this.anno,
    mese = this.mese
)
