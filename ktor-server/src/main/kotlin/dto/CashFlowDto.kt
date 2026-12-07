package dto

import entity.CashFlowEntity
import enums.CategoriaContoEnum
import enums.CategoriaSpesaEnum
import enums.ContoEnum
import enums.TipoMovimentoEnum
import kotlinx.datetime.LocalDate
import kotlinx.serialization.Serializable

@Serializable
data class CashFlowDto(
    val id: Int,
    val data: LocalDate,
    val conto: ContoEnum,
    val esercente: String,
    val importo: Double,
    val importoAssoluto: Double,
    val categoriaOriginale: CategoriaSpesaEnum,
    val macroCategoria: CategoriaSpesaEnum,
    val note: String?,
    val tipo: TipoMovimentoEnum,
    val anno: Int,
    val mese: Int
)

@Serializable
data class CreateCashFlowDto(
    val data: LocalDate,
    val conto: ContoEnum,
    val esercente: String,
    val importo: Double,
    val categoriaOriginale: CategoriaSpesaEnum,
    val macroCategoria: CategoriaSpesaEnum? = null,
    val note: String? = null,
    val tipo: TipoMovimentoEnum
)

@Serializable
data class UpdateCashFlowDto(
    val data: LocalDate? = null,
    val conto: ContoEnum? = null,
    val esercente: String? = null,
    val importo: Double? = null,
    val categoriaOriginale: CategoriaSpesaEnum? = null,
    val macroCategoria: CategoriaSpesaEnum? = null,
    val note: String? = null,
    val tipo: TipoMovimentoEnum? = null
)

@Serializable
data class CsvUploadResultDto(
    val totalRows: Int,
    val filteredOut: Int,
    val inserted: Int,
    val skippedDuplicates: Int,
    val aiClassifiedDescriptions: Int,
    val cachedDescriptions: Int,
    val balancesUpdated: Int
)

@Serializable
data class CategoryTotalDto(
    val categoria: CategoriaSpesaEnum,
    val totale: Double,
    val count: Long
)

@Serializable
data class MonthlyCashFlowDto(
    val anno: Int,
    val mese: Int,
    val entrate: Double,
    val uscite: Double,
    val trasferimenti: Double,
    val netto: Double
)

@Serializable
data class CashFlowSummaryDto(
    val totaleEntrate: Double,
    val totaleUscite: Double,
    val totaleTrasferimenti: Double,
    val saldoNetto: Double,
    val count: Long,
    val perCategoria: List<CategoryTotalDto>,
    val perMese: List<MonthlyCashFlowDto>
)

@Serializable
data class FinanceEnumsDto(
    val conti: List<ContoEnum>,
    val categorieConto: List<CategoriaContoEnum>,
    val categorieSpesa: List<CategoriaSpesaEnum>,
    val tipiMovimento: List<TipoMovimentoEnum>
)

@Serializable
data class PagedResponse<T>(
    val data: List<T>,
    val totalElements: Long,
    val page: Int,
    val size: Int
)

fun CashFlowEntity.toDto() = CashFlowDto(
    id = this.id.value,
    data = this.data,
    conto = this.conto,
    esercente = this.esercente,
    importo = this.importo,
    importoAssoluto = this.importoAssoluto,
    categoriaOriginale = this.categoriaOriginale,
    macroCategoria = this.macroCategoria,
    note = this.note,
    tipo = this.tipo,
    anno = this.anno,
    mese = this.mese
)
