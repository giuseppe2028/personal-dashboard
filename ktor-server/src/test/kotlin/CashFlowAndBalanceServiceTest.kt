package com.kotlin

import config.AiConfig
import connector.GeminiConnector
import dto.CalculateBalanceRequestDto
import dto.CreateCashFlowDto
import dto.UpsertBalanceDto
import enums.CategoriaContoEnum
import enums.CategoriaSpesaEnum
import enums.ContoEnum
import enums.TipoMovimentoEnum
import kotlinx.coroutines.runBlocking
import kotlinx.datetime.LocalDate
import repository.BalanceRepository
import repository.CashFlowRepository
import service.BalanceServiceImpl
import service.CashFlowAiService
import service.CashFlowClassifier
import service.CashFlowServiceImpl
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class CashFlowAndBalanceServiceTest {

    private lateinit var cashFlowRepository: CashFlowRepository
    private lateinit var balanceRepository: BalanceRepository
    private lateinit var balanceService: BalanceServiceImpl
    private val aiCalls = mutableListOf<List<String>>()

    private val fakeClassifier = object : CashFlowClassifier {
        override suspend fun classify(descriptions: List<String>): Map<String, CategoriaSpesaEnum> {
            aiCalls.add(descriptions)
            return descriptions.associateWith { desc ->
                when {
                    desc.equals("Conad", ignoreCase = true) -> CategoriaSpesaEnum.SPESA
                    desc.equals("Esselunga", ignoreCase = true) -> CategoriaSpesaEnum.SPESA
                    desc.equals("iliad", ignoreCase = true) -> CategoriaSpesaEnum.ABBONAMENTI
                    desc.equals("Lime", ignoreCase = true) -> CategoriaSpesaEnum.TRASPORTI
                    desc.startsWith("Pagamento da parte di") -> CategoriaSpesaEnum.RIMBORSO
                    desc.startsWith("Ricarica di Apple Pay") -> CategoriaSpesaEnum.BONIFICO
                    else -> CategoriaSpesaEnum.ALTRO
                }
            }
        }
    }

    private lateinit var cashFlowService: CashFlowServiceImpl

    private val revolutCsv = """
        Tipo,Prodotto,Data di inizio,Data di completamento,Descrizione,Importo,Costo,Valuta,State,Saldo
        Pagamento,Attuale,2026-10-23 08:09:51,2026-10-23 08:09:51,Accredita EUR Macchina fotografica da EUR,-0.01,0.00,EUR,COMPLETATO,86.78
        Pagamento,Attuale,2026-10-24 05:22:15,2026-10-24 05:22:15,Pagamento da parte di FRANCESCO MORANA,4.00,0.00,EUR,COMPLETATO,86.34
        Ricarica,Attuale,2026-10-24 15:38:48,2026-10-24 15:38:49,Ricarica di Apple Pay con *4543,50.00,0.00,EUR,COMPLETATO,101.79
        Ricarica,Attuale,2026-10-24 23:40:34,2026-10-24 23:40:35,Ricarica di Apple Pay con *4543,50.00,0.00,EUR,COMPLETATO,150.79
        Pagamento con carta,Attuale,2026-10-24 23:40:44,,Free2Move,-58.00,0.00,EUR,OPERAZIONE ANNULLATA,
        Pagamento con carta,Attuale,2026-10-23 08:09:49,2026-10-24 06:37:49,iliad,-9.99,0.00,EUR,COMPLETATO,85.35
        Pagamento con carta,Attuale,2026-10-23 20:33:16,2026-10-24 13:10:37,Conad,-24.76,0.00,EUR,COMPLETATO,51.79
        Pagamento con carta,Attuale,2026-10-25 00:13:42,2026-10-25 04:39:48,Lime,-5.48,0.00,EUR,COMPLETATO,142.59
        Pagamento,Attuale,2026-10-25 15:19:09,2026-10-25 15:19:09,Pagamento da parte di ALESSIA CANCEMI,4.00,0.00,EUR,COMPLETATO,172.06
        Pagamento,Risparmi,2026-10-25 15:03:28,2026-10-25 15:03:28,Accredita EUR Macchina fotografica da EUR,0.50,0.00,EUR,COMPLETATO,268.95
    """.trimIndent()

    @BeforeTest
    fun setUp() {
        TestDb.setup()
        aiCalls.clear()
        cashFlowRepository = CashFlowRepository()
        balanceRepository = BalanceRepository()
        cashFlowService = CashFlowServiceImpl(fakeClassifier, cashFlowRepository, balanceRepository)
        balanceService = BalanceServiceImpl(balanceRepository)
    }

    @Test
    fun `processCsv imports transactions, extracts balances, and deduplicates on re-upload`() = runBlocking {
        val first = cashFlowService.processCsv(revolutCsv.toByteArray(), ContoEnum.REVOLUT)

        assertEquals(10, first.totalRows)
        assertEquals(3, first.filteredOut) // Accredita EUR + OPERAZIONE ANNULLATA + Risparmi
        assertEquals(7, first.inserted)
        assertEquals(0, first.skippedDuplicates)
        assertEquals(6, first.aiClassifiedDescriptions) // 2x Ricarica Apple Pay deduplicated to 1 description
        assertEquals(0, first.cachedDescriptions)
        assertEquals(2, first.balancesUpdated)
        assertEquals(1, aiCalls.size)

        // Second upload of identical CSV must skip all duplicates and skip AI completely
        val second = cashFlowService.processCsv(revolutCsv.toByteArray(), ContoEnum.REVOLUT)
        assertEquals(0, second.inserted)
        assertEquals(7, second.skippedDuplicates)
        assertEquals(0, second.aiClassifiedDescriptions)
        assertEquals(1, aiCalls.size) // no additional AI call!
    }

    @Test
    fun `processCsv reuses known merchant categories from DB and only sends unknown merchants to AI`() = runBlocking {
        cashFlowService.processCsv(revolutCsv.toByteArray(), ContoEnum.REVOLUT)
        assertEquals(1, aiCalls.size)

        val nextCsv = """
            Tipo,Prodotto,Data di inizio,Data di completamento,Descrizione,Importo,Costo,Valuta,State,Saldo
            Pagamento con carta,Attuale,2026-11-01 10:00:00,2026-11-01 10:00:00,Conad,-15.00,0.00,EUR,COMPLETATO,157.06
            Pagamento con carta,Attuale,2026-11-02 10:00:00,2026-11-02 10:00:00,Esselunga,-30.00,0.00,EUR,COMPLETATO,127.06
        """.trimIndent()

        val result = cashFlowService.processCsv(nextCsv.toByteArray(), ContoEnum.REVOLUT)
        assertEquals(2, result.inserted)
        assertEquals(1, result.cachedDescriptions)       // Conad reused from DB
        assertEquals(1, result.aiClassifiedDescriptions) // Only Esselunga sent to AI
        assertEquals(2, aiCalls.size)
        assertEquals(listOf("Esselunga"), aiCalls[1])
    }

    @Test
    fun `summary separates TRASFERIMENTO from ENTRATA and aggregates categories and months`() = runBlocking {
        cashFlowService.processCsv(revolutCsv.toByteArray(), ContoEnum.REVOLUT)

        val summary = cashFlowService.getSummary(anno = 2026, mese = 10)
        // Entrate: 4.00 (Francesco) + 4.00 (Alessia) = 8.00 (NOT the 100.00 Apple Pay top-ups!)
        assertEquals(8.0, summary.totaleEntrate)
        // Uscite: 9.99 + 24.76 + 5.48 = 40.23
        assertEquals(40.23, summary.totaleUscite)
        // Trasferimenti: 50.00 + 50.00 = 100.00
        assertEquals(100.0, summary.totaleTrasferimenti)
        assertEquals(-32.23, summary.saldoNetto)
        assertEquals(7L, summary.count)
        assertEquals(1, summary.perMese.size)
        assertEquals(2026, summary.perMese[0].anno)
        assertEquals(10, summary.perMese[0].mese)
        assertTrue(summary.perCategoria.any { it.categoria == CategoriaSpesaEnum.SPESA && it.totale == 24.76 })
    }

    @Test
    fun `search supports filtering by categoria, tipo, mese and sorting by importo`() = runBlocking {
        cashFlowService.processCsv(revolutCsv.toByteArray(), ContoEnum.REVOLUT)

        val usciteAsc = cashFlowService.searchCashFlow(
            tipo = TipoMovimentoEnum.USCITA,
            anno = 2026,
            mese = 10,
            sortBy = "importo",
            sortDir = "asc"
        )
        assertEquals(3L, usciteAsc.totalElements)
        assertEquals("Conad", usciteAsc.data[0].esercente) // -24.76 is smallest signed number
        assertEquals("iliad", usciteAsc.data[1].esercente) // -9.99
        assertEquals("Lime", usciteAsc.data[2].esercente)  // -5.48

        val onlySpesa = cashFlowService.searchCashFlow(categoria = CategoriaSpesaEnum.SPESA)
        assertEquals(1L, onlySpesa.totalElements)
        assertEquals("Conad", onlySpesa.data[0].esercente)
    }

    @Test
    fun `manual balance override is preserved on subsequent CSV imports and patrimonio summary carries forward`() = runBlocking {
        // 1. Import Revolut CSV -> auto creates Oct 2026 Revolut LIQUIDITA (172.06) & CONTO_DEPOSITO (268.95)
        cashFlowService.processCsv(revolutCsv.toByteArray(), ContoEnum.REVOLUT)

        val octBalances = balanceService.getAllBalances(anno = 2026, mese = 10)
        assertEquals(2, octBalances.size)

        // 2. User manually overrides Revolut LIQUIDITA for Oct 2026 to 200.00
        val revLiq = octBalances.first { it.categoria == CategoriaContoEnum.LIQUIDITA }
        balanceService.updateBalance(
            revLiq.id,
            UpsertBalanceDto(
                data = LocalDate(2026, 10, 31),
                categoria = CategoriaContoEnum.LIQUIDITA,
                conto = ContoEnum.REVOLUT,
                saldo = 200.00,
                note = "Override manuale"
            )
        )

        // 3. Re-uploading CSV must NOT overwrite manual override
        cashFlowService.processCsv(revolutCsv.toByteArray(), ContoEnum.REVOLUT)
        assertEquals(200.00, balanceService.getBalanceById(revLiq.id).saldo)

        // 4. Add Sep 2026 Unicredit LIQUIDITA (1000.00) and Oct 2026 Trade Republic CONTO_TITOLI (500.00)
        balanceService.upsertBalance(
            UpsertBalanceDto(
                data = LocalDate(2026, 9, 30),
                categoria = CategoriaContoEnum.LIQUIDITA,
                conto = ContoEnum.UNICREDIT,
                saldo = 1000.00,
                note = "Snapshot settembre"
            )
        )
        balanceService.upsertBalance(
            UpsertBalanceDto(
                data = LocalDate(2026, 10, 31),
                categoria = CategoriaContoEnum.CONTO_TITOLI,
                conto = ContoEnum.TRADE_REPUBLIC,
                saldo = 500.00,
                note = "ETF"
            )
        )

        val summary = balanceService.getSummary()
        // Total: Unicredit 1000 + Revolut Liq 200 + Revolut Dep 268.95 + Trade Republic 500 = 1968.95
        assertEquals(1968.95, summary.totalePatrimonio)
        assertEquals(2, summary.trend.size)
        // Sep 2026: 1000.00
        assertEquals(1000.0, summary.trend[0].totale)
        // Oct 2026: carry-forward Unicredit 1000 + Oct additions = 1968.95
        assertEquals(1968.95, summary.trend[1].totale)
    }

    @Test
    fun `calculateAndSaveBalance computes sum from cashflow movements`() {
        cashFlowService.createCashFlow(
            CreateCashFlowDto(
                data = LocalDate(2026, 10, 1),
                conto = ContoEnum.UNICREDIT,
                esercente = "Stipendio",
                importo = 2000.0,
                categoriaOriginale = CategoriaSpesaEnum.BONIFICO,
                tipo = TipoMovimentoEnum.ENTRATA
            )
        )
        cashFlowService.createCashFlow(
            CreateCashFlowDto(
                data = LocalDate(2026, 10, 5),
                conto = ContoEnum.UNICREDIT,
                esercente = "Affitto",
                importo = -750.0,
                categoriaOriginale = CategoriaSpesaEnum.AFFITTO,
                tipo = TipoMovimentoEnum.USCITA
            )
        )

        val calculated = balanceService.calculateAndSaveBalance(
            CalculateBalanceRequestDto(
                conto = ContoEnum.UNICREDIT,
                categoria = CategoriaContoEnum.LIQUIDITA,
                data = LocalDate(2026, 10, 31)
            )
        )

        assertEquals(1250.0, calculated.saldo)
        assertEquals(ContoEnum.UNICREDIT, calculated.conto)
        assertEquals(CategoriaContoEnum.LIQUIDITA, calculated.categoria)
    }

    @Test
    fun `CashFlowAiService parseResponse handles markdown fences, case insensitivity, and fallback to ALTRO`() {
        val service = CashFlowAiService(GeminiConnector(AiConfig(apiKey = "test", model = "test")))
        val raw = """
            ```json
            {
              "Conad": "spesa",
              "iliad": "ABBONAMENTI",
              "Strano": "CATEGORIA_INESISTENTE"
            }
            ```
        """.trimIndent()

        val result = service.parseResponse(raw, listOf("Conad", "iliad", "Strano", "Mancante"))
        assertEquals(CategoriaSpesaEnum.SPESA, result["Conad"])
        assertEquals(CategoriaSpesaEnum.ABBONAMENTI, result["iliad"])
        assertEquals(CategoriaSpesaEnum.ALTRO, result["Strano"])
        assertEquals(CategoriaSpesaEnum.ALTRO, result["Mancante"])
    }
}
