package service

import dto.BalanceDto
import dto.BalanceSummaryDto
import dto.CalculateBalanceRequestDto
import dto.UpsertBalanceDto
import enums.CategoriaContoEnum
import enums.ContoEnum
import io.ktor.server.plugins.NotFoundException
import kotlinx.datetime.toKotlinLocalDate
import org.slf4j.LoggerFactory
import repository.BalanceRepository
import java.time.LocalDate as JavaLocalDate

class BalanceServiceImpl(
    private val balanceRepository: BalanceRepository
) : BalanceService {

    private val logger = LoggerFactory.getLogger(BalanceServiceImpl::class.java)

    override fun getAllBalances(
        anno: Int?,
        mese: Int?,
        conto: ContoEnum?,
        categoria: CategoriaContoEnum?,
        sortBy: String?,
        sortDir: String?
    ): List<BalanceDto> {
        logger.info(
            "Fetching balances anno={} mese={} conto={} categoria={} sortBy={} sortDir={}",
            anno, mese, conto, categoria, sortBy, sortDir
        )
        return balanceRepository.findAll(
            annoParam = anno,
            meseParam = mese,
            contoParam = conto,
            categoriaParam = categoria,
            sortBy = sortBy,
            sortDir = sortDir
        )
    }

    override fun getBalanceById(id: Int): BalanceDto {
        logger.info("Fetching balance id={}", id)
        return balanceRepository.findById(id) ?: run {
            logger.warn("Balance not found id={}", id)
            throw NotFoundException("Balance not found: $id")
        }
    }

    override fun upsertBalance(dto: UpsertBalanceDto): BalanceDto {
        logger.info(
            "Upserting manual balance conto={} categoria={} data={} saldo={}",
            dto.conto, dto.categoria, dto.data, dto.saldo
        )
        val saved = balanceRepository.upsert(dto, preserveManualOverride = false)
            ?: error("Manual balance upsert should never return null")
        logger.info("Balance saved id={}", saved.id)
        return saved
    }

    override fun updateBalance(id: Int, dto: UpsertBalanceDto): BalanceDto {
        logger.info("Manual override balance id={} saldo={}", id, dto.saldo)
        val updated = balanceRepository.update(id, dto) ?: run {
            logger.warn("Balance not found for override id={}", id)
            throw NotFoundException("Balance not found: $id")
        }
        logger.info("Balance updated id={}", id)
        return updated
    }

    override fun deleteBalance(id: Int) {
        logger.info("Deleting balance id={}", id)
        val deleted = balanceRepository.delete(id)
        if (!deleted) {
            logger.warn("Balance not found for delete id={}", id)
            throw NotFoundException("Balance not found: $id")
        }
        logger.info("Balance deleted id={}", id)
    }

    override fun calculateAndSaveBalance(request: CalculateBalanceRequestDto): BalanceDto {
        val targetDate = request.data ?: JavaLocalDate.now().toKotlinLocalDate()
        val calculatedSaldo = balanceRepository.calculateFromCashFlow(request.conto, targetDate)
        logger.info(
            "Calculated balance from cashflow conto={} categoria={} upToDate={} saldo={}",
            request.conto, request.categoria, targetDate, calculatedSaldo
        )

        val note = request.note?.takeIf { it.isNotBlank() }
            ?: "Calcolato da CashFlow (${request.conto})"

        return balanceRepository.upsert(
            UpsertBalanceDto(
                data = targetDate,
                categoria = request.categoria,
                conto = request.conto,
                saldo = calculatedSaldo,
                note = note
            ),
            preserveManualOverride = false
        ) ?: error("Calculated balance upsert should never return null")
    }

    override fun getSummary(anno: Int?): BalanceSummaryDto {
        logger.info("Computing patrimonio summary anno={}", anno)
        return balanceRepository.getSummary(annoFilter = anno)
    }
}
