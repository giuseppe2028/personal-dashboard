package service

import dto.CashFlowDto
import dto.CashFlowSummaryDto
import dto.CreateCashFlowDto
import dto.CsvUploadResultDto
import dto.PagedResponse
import dto.UpdateCashFlowDto
import enums.CategoriaSpesaEnum
import enums.ContoEnum
import enums.TipoMovimentoEnum

interface CashFlowService {
    /**
     * Processa un CSV caricato, deduplica i movimenti già presenti, classifica
     * tramite AI solo gli esercenti nuovi, salva nel DB e aggiorna gli snapshot
     * del patrimonio se presenti nel CSV.
     */
    suspend fun processCsv(csv: ByteArray, conto: ContoEnum): CsvUploadResultDto

    fun searchCashFlow(
        page: Int = 1,
        size: Int = 50,
        conto: ContoEnum? = null,
        tipo: TipoMovimentoEnum? = null,
        anno: Int? = null,
        mese: Int? = null,
        categoria: CategoriaSpesaEnum? = null,
        searchQuery: String? = null,
        sortBy: String? = null,
        sortDir: String? = null
    ): PagedResponse<CashFlowDto>

    fun createCashFlow(dto: CreateCashFlowDto): CashFlowDto

    fun updateCashFlow(id: Int, dto: UpdateCashFlowDto): CashFlowDto

    fun deleteCashFlow(id: Int)

    fun getSummary(
        anno: Int? = null,
        mese: Int? = null,
        conto: ContoEnum? = null,
        categoria: CategoriaSpesaEnum? = null,
        tipo: TipoMovimentoEnum? = null
    ): CashFlowSummaryDto

    fun exportExcel(
        conto: ContoEnum? = null,
        tipo: TipoMovimentoEnum? = null,
        anno: Int? = null,
        mese: Int? = null,
        categoria: CategoriaSpesaEnum? = null,
        searchQuery: String? = null,
        sortBy: String? = null,
        sortDir: String? = null
    ): ByteArray
}
