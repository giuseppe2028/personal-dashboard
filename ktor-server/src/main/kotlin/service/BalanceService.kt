package service

import dto.BalanceDto
import dto.BalanceSummaryDto
import dto.CalculateBalanceRequestDto
import dto.UpsertBalanceDto
import enums.CategoriaContoEnum
import enums.ContoEnum

interface BalanceService {
    fun getAllBalances(
        anno: Int? = null,
        mese: Int? = null,
        conto: ContoEnum? = null,
        categoria: CategoriaContoEnum? = null,
        sortBy: String? = null,
        sortDir: String? = null
    ): List<BalanceDto>

    fun getBalanceById(id: Int): BalanceDto

    fun upsertBalance(dto: UpsertBalanceDto): BalanceDto

    fun updateBalance(id: Int, dto: UpsertBalanceDto): BalanceDto

    fun deleteBalance(id: Int)

    fun calculateAndSaveBalance(request: CalculateBalanceRequestDto): BalanceDto

    fun getSummary(anno: Int? = null): BalanceSummaryDto
}
