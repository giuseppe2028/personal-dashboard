package com.kotlin

import enums.CategoriaContoEnum
import enums.TipoMovimentoEnum
import kotlinx.datetime.LocalDate
import mapper.RevolutCsvMapper
import util.CsvParser
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotEquals
import kotlin.test.assertTrue

class RevolutCsvMapperTest {

    private val sampleRevolutCsv = """
        Tipo,Prodotto,Data di inizio,Data di completamento,Descrizione,Importo,Costo,Valuta,State,Saldo
        Pagamento,Attuale,2026-10-23 08:09:51,2026-10-23 08:09:51,Accredita EUR Macchina fotografica da EUR,-0.01,0.00,EUR,COMPLETATO,86.78
        Pagamento,Attuale,2026-10-24 05:22:15,2026-10-24 05:22:15,Pagamento da parte di FRANCESCO MORANA,4.00,0.00,EUR,COMPLETATO,86.34
        Ricarica,Attuale,2026-10-24 15:38:48,2026-10-24 15:38:49,Ricarica di Apple Pay con *4543,50.00,0.00,EUR,COMPLETATO,101.79
        Ricarica,Attuale,2026-10-24 23:40:34,2026-10-24 23:40:35,Ricarica di Apple Pay con *4543,50.00,0.00,EUR,COMPLETATO,150.79
        Pagamento con carta,Attuale,2026-10-24 23:40:44,,Free2Move,-58.00,0.00,EUR,OPERAZIONE ANNULLATA,
        Pagamento con carta,Attuale,2026-10-23 08:09:49,2026-10-24 06:37:49,iliad,-9.99,0.00,EUR,COMPLETATO,85.35
        Pagamento con carta,Attuale,2026-10-23 20:33:16,2026-10-24 13:10:37,Conad,-24.76,0.00,EUR,COMPLETATO,51.79
        Pagamento,Attuale,2026-10-25 15:19:09,2026-10-25 15:19:09,Pagamento da parte di ALESSIA CANCEMI,4.00,0.00,EUR,COMPLETATO,172.06
        Pagamento,Risparmi,2026-10-23 08:09:51,2026-10-23 08:09:51,Accredita EUR Macchina fotografica da EUR,0.01,0.00,EUR,COMPLETATO,259.06
        Pagamento,Risparmi,2026-10-25 15:03:28,2026-10-25 15:03:28,Accredita EUR Macchina fotografica da EUR,0.50,0.00,EUR,COMPLETATO,268.95
    """.trimIndent()

    @Test
    fun `filters internal vault transfers, savings pocket and cancelled operations`() {
        val parsed = CsvParser.parse(sampleRevolutCsv.toByteArray())
        val mapped = RevolutCsvMapper.map(parsed.rows)

        // 10 raw rows -> minus 1 Accredita EUR, 1 OPERAZIONE ANNULLATA, 2 Risparmi = 6 valid rows
        assertEquals(6, mapped.size)
        assertTrue(mapped.none { it.esercente.startsWith("Accredita EUR") })
        assertTrue(mapped.none { it.esercente == "Free2Move" })
        assertTrue(mapped.none { it.prodotto == "Risparmi" })
    }

    @Test
    fun `two same-day identical amount Apple Pay topups get distinct external hashes`() {
        val parsed = CsvParser.parse(sampleRevolutCsv.toByteArray())
        val mapped = RevolutCsvMapper.map(parsed.rows)
        val topUps = mapped.filter { it.tipo == "Ricarica" }

        assertEquals(2, topUps.size)
        assertNotEquals(topUps[0].externalHash, topUps[1].externalHash)
    }

    @Test
    fun `determineTipo maps Ricarica to TRASFERIMENTO, positive Pagamento to ENTRATA, negative to USCITA`() {
        val parsed = CsvParser.parse(sampleRevolutCsv.toByteArray())
        val mapped = RevolutCsvMapper.map(parsed.rows)

        val ricarica = mapped.first { it.tipo == "Ricarica" }
        val rimborso = mapped.first { it.esercente.contains("FRANCESCO MORANA") }
        val spesa = mapped.first { it.esercente == "Conad" }

        assertEquals(TipoMovimentoEnum.TRASFERIMENTO, RevolutCsvMapper.determineTipo(ricarica))
        assertEquals(TipoMovimentoEnum.ENTRATA, RevolutCsvMapper.determineTipo(rimborso))
        assertEquals(TipoMovimentoEnum.USCITA, RevolutCsvMapper.determineTipo(spesa))
    }

    @Test
    fun `extractBalances picks latest completed Saldo for Attuale and Risparmi`() {
        val parsed = CsvParser.parse(sampleRevolutCsv.toByteArray())
        val balances = RevolutCsvMapper.extractBalances(parsed.rows)

        assertEquals(2, balances.size)

        val liquidita = balances.first { it.categoria == CategoriaContoEnum.LIQUIDITA }
        assertEquals(172.06, liquidita.saldo)
        assertEquals(LocalDate(2026, 10, 25), liquidita.data)

        val deposito = balances.first { it.categoria == CategoriaContoEnum.CONTO_DEPOSITO }
        assertEquals(268.95, deposito.saldo)
        assertEquals(LocalDate(2026, 10, 25), deposito.data)
    }
}
