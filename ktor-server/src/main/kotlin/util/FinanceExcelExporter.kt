package util

import dto.BalanceDto
import dto.BalanceSummaryDto
import dto.CashFlowDto
import dto.CashFlowSummaryDto
import java.io.ByteArrayOutputStream
import java.nio.charset.StandardCharsets
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream

/**
 * Generatore nativo Office Open XML (.xlsx) leggero e privo di dipendenze pesanti.
 * Produce un workbook Excel valido con 3 fogli:
 *   1. Riepilogo  (totali, breakdown per categoria, storico mensile)
 *   2. CashFlow   (tutti i movimenti filtrati con autofilter e formato valuta)
 *   3. Patrimonio (totale patrimonio + storico snapshot per conto)
 *
 * Include protezione anti-Formula-Injection sulle celle testuali.
 */
object FinanceExcelExporter {

    private sealed interface CellValue {
        data class Str(val value: String, val style: Int = STYLE_DEFAULT) : CellValue
        data class Num(val value: Double, val style: Int = STYLE_CURRENCY) : CellValue
        data class IntVal(val value: Long, val style: Int = STYLE_INT) : CellValue
    }

    private const val STYLE_DEFAULT = 0
    private const val STYLE_HEADER = 1
    private const val STYLE_SECTION = 2
    private const val STYLE_CURRENCY = 3
    private const val STYLE_INT = 4
    private const val STYLE_BOLD_CURRENCY = 5

    fun generate(
        transactions: List<CashFlowDto>,
        summary: CashFlowSummaryDto,
        balances: List<BalanceDto>,
        balanceSummary: BalanceSummaryDto
    ): ByteArray {
        val out = ByteArrayOutputStream()
        ZipOutputStream(out).use { zip ->
            writeEntry(zip, "[Content_Types].xml", contentTypesXml())
            writeEntry(zip, "_rels/.rels", rootRelsXml())
            writeEntry(zip, "xl/workbook.xml", workbookXml())
            writeEntry(zip, "xl/_rels/workbook.xml.rels", workbookRelsXml())
            writeEntry(zip, "xl/styles.xml", stylesXml())
            writeEntry(zip, "xl/worksheets/sheet1.xml", buildSummarySheet(summary))
            writeEntry(zip, "xl/worksheets/sheet2.xml", buildCashFlowSheet(transactions))
            writeEntry(zip, "xl/worksheets/sheet3.xml", buildPatrimonioSheet(balances, balanceSummary))
        }
        return out.toByteArray()
    }

    private fun buildSummarySheet(summary: CashFlowSummaryDto): String {
        val rows = mutableListOf<List<CellValue>>()

        rows.add(listOf(CellValue.Str("RIEPILOGO FINANZE", STYLE_SECTION)))
        rows.add(
            listOf(
                CellValue.Str("Voce", STYLE_HEADER),
                CellValue.Str("Valore", STYLE_HEADER)
            )
        )
        rows.add(listOf(CellValue.Str("Totale Entrate"), CellValue.Num(summary.totaleEntrate, STYLE_BOLD_CURRENCY)))
        rows.add(listOf(CellValue.Str("Totale Uscite"), CellValue.Num(summary.totaleUscite, STYLE_BOLD_CURRENCY)))
        rows.add(listOf(CellValue.Str("Totale Trasferimenti"), CellValue.Num(summary.totaleTrasferimenti, STYLE_CURRENCY)))
        rows.add(listOf(CellValue.Str("Saldo Netto (Entrate - Uscite)"), CellValue.Num(summary.saldoNetto, STYLE_BOLD_CURRENCY)))
        rows.add(listOf(CellValue.Str("Numero Movimenti"), CellValue.IntVal(summary.count)))

        rows.add(emptyList())
        rows.add(listOf(CellValue.Str("SPESE E MOVIMENTI PER CATEGORIA", STYLE_SECTION)))
        rows.add(
            listOf(
                CellValue.Str("Categoria", STYLE_HEADER),
                CellValue.Str("Totale (€)", STYLE_HEADER),
                CellValue.Str("N. Movimenti", STYLE_HEADER)
            )
        )
        summary.perCategoria.forEach { cat ->
            rows.add(
                listOf(
                    CellValue.Str(cat.categoria.name),
                    CellValue.Num(cat.totale),
                    CellValue.IntVal(cat.count)
                )
            )
        }

        rows.add(emptyList())
        rows.add(listOf(CellValue.Str("STORICO MENSILE", STYLE_SECTION)))
        rows.add(
            listOf(
                CellValue.Str("Anno", STYLE_HEADER),
                CellValue.Str("Mese", STYLE_HEADER),
                CellValue.Str("Entrate (€)", STYLE_HEADER),
                CellValue.Str("Uscite (€)", STYLE_HEADER),
                CellValue.Str("Trasferimenti (€)", STYLE_HEADER),
                CellValue.Str("Netto (€)", STYLE_HEADER)
            )
        )
        summary.perMese.forEach { m ->
            rows.add(
                listOf(
                    CellValue.IntVal(m.anno.toLong()),
                    CellValue.IntVal(m.mese.toLong()),
                    CellValue.Num(m.entrate),
                    CellValue.Num(m.uscite),
                    CellValue.Num(m.trasferimenti),
                    CellValue.Num(m.netto, STYLE_BOLD_CURRENCY)
                )
            )
        }

        return buildWorksheetXml(
            rows = rows,
            colWidths = listOf(30.0, 18.0, 18.0, 18.0, 20.0, 18.0)
        )
    }

    private fun buildCashFlowSheet(transactions: List<CashFlowDto>): String {
        val rows = mutableListOf<List<CellValue>>()
        rows.add(
            listOf(
                CellValue.Str("ID", STYLE_HEADER),
                CellValue.Str("Data", STYLE_HEADER),
                CellValue.Str("Anno", STYLE_HEADER),
                CellValue.Str("Mese", STYLE_HEADER),
                CellValue.Str("Conto", STYLE_HEADER),
                CellValue.Str("Esercente", STYLE_HEADER),
                CellValue.Str("Categoria", STYLE_HEADER),
                CellValue.Str("Tipo", STYLE_HEADER),
                CellValue.Str("Importo (€)", STYLE_HEADER),
                CellValue.Str("Importo Assoluto (€)", STYLE_HEADER),
                CellValue.Str("Note", STYLE_HEADER)
            )
        )

        transactions.forEach { tx ->
            rows.add(
                listOf(
                    CellValue.IntVal(tx.id.toLong()),
                    CellValue.Str(tx.data.toString()),
                    CellValue.IntVal(tx.anno.toLong()),
                    CellValue.IntVal(tx.mese.toLong()),
                    CellValue.Str(tx.conto.name),
                    CellValue.Str(tx.esercente),
                    CellValue.Str(tx.macroCategoria.name),
                    CellValue.Str(tx.tipo.name),
                    CellValue.Num(tx.importo),
                    CellValue.Num(tx.importoAssoluto),
                    CellValue.Str(tx.note.orEmpty())
                )
            )
        }

        val lastRow = rows.size.coerceAtLeast(1)
        return buildWorksheetXml(
            rows = rows,
            colWidths = listOf(8.0, 14.0, 8.0, 8.0, 18.0, 34.0, 20.0, 16.0, 16.0, 18.0, 28.0),
            autoFilterRef = "A1:K$lastRow"
        )
    }

    private fun buildPatrimonioSheet(
        balances: List<BalanceDto>,
        summary: BalanceSummaryDto
    ): String {
        val rows = mutableListOf<List<CellValue>>()
        rows.add(listOf(CellValue.Str("RIEPILOGO PATRIMONIO", STYLE_SECTION)))
        rows.add(
            listOf(
                CellValue.Str("Patrimonio Totale Attuale", STYLE_HEADER),
                CellValue.Num(summary.totalePatrimonio, STYLE_BOLD_CURRENCY)
            )
        )

        rows.add(emptyList())
        rows.add(listOf(CellValue.Str("ALLOCAZIONE PER CATEGORIA CONTO", STYLE_SECTION)))
        rows.add(
            listOf(
                CellValue.Str("Categoria Conto", STYLE_HEADER),
                CellValue.Str("Totale (€)", STYLE_HEADER)
            )
        )
        summary.perCategoria.forEach { c ->
            rows.add(listOf(CellValue.Str(c.categoria.name), CellValue.Num(c.totale)))
        }

        rows.add(emptyList())
        rows.add(listOf(CellValue.Str("STORICO SNAPSHOT SALDI", STYLE_SECTION)))
        rows.add(
            listOf(
                CellValue.Str("Data", STYLE_HEADER),
                CellValue.Str("Anno", STYLE_HEADER),
                CellValue.Str("Mese", STYLE_HEADER),
                CellValue.Str("Conto", STYLE_HEADER),
                CellValue.Str("Categoria", STYLE_HEADER),
                CellValue.Str("Saldo (€)", STYLE_HEADER),
                CellValue.Str("Note", STYLE_HEADER)
            )
        )
        balances.forEach { b ->
            rows.add(
                listOf(
                    CellValue.Str(b.data.toString()),
                    CellValue.IntVal(b.anno.toLong()),
                    CellValue.IntVal(b.mese.toLong()),
                    CellValue.Str(b.conto.name),
                    CellValue.Str(b.categoria.name),
                    CellValue.Num(b.saldo),
                    CellValue.Str(b.note.orEmpty())
                )
            )
        }

        return buildWorksheetXml(
            rows = rows,
            colWidths = listOf(28.0, 10.0, 10.0, 18.0, 20.0, 16.0, 32.0)
        )
    }

    private fun buildWorksheetXml(
        rows: List<List<CellValue>>,
        colWidths: List<Double>,
        autoFilterRef: String? = null
    ): String {
        val sb = StringBuilder(4096)
        sb.append("""<?xml version="1.0" encoding="UTF-8" standalone="yes"?>""")
        sb.append("""<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">""")

        if (colWidths.isNotEmpty()) {
            sb.append("<cols>")
            colWidths.forEachIndexed { i, width ->
                val idx = i + 1
                sb.append("""<col min="$idx" max="$idx" width="$width" customWidth="1"/>""")
            }
            sb.append("</cols>")
        }

        sb.append("<sheetData>")
        rows.forEachIndexed { rowIdx, cells ->
            val r = rowIdx + 1
            if (cells.isEmpty()) {
                sb.append("""<row r="$r"/>""")
            } else {
                sb.append("""<row r="$r">""")
                cells.forEachIndexed { colIdx, cell ->
                    val ref = "${colLetters(colIdx)}$r"
                    when (cell) {
                        is CellValue.Str -> {
                            val safe = escapeXml(preventFormulaInjection(cell.value))
                            sb.append("""<c r="$ref" t="inlineStr" s="${cell.style}"><is><t>$safe</t></is></c>""")
                        }
                        is CellValue.Num -> {
                            val numStr = if (cell.value.isFinite()) cell.value.toString() else "0"
                            sb.append("""<c r="$ref" s="${cell.style}"><v>$numStr</v></c>""")
                        }
                        is CellValue.IntVal -> {
                            sb.append("""<c r="$ref" s="${cell.style}"><v>${cell.value}</v></c>""")
                        }
                    }
                }
                sb.append("</row>")
            }
        }
        sb.append("</sheetData>")

        if (autoFilterRef != null) {
            sb.append("""<autoFilter ref="$autoFilterRef"/>""")
        }

        sb.append("</worksheet>")
        return sb.toString()
    }

    private fun colLetters(indexZeroBased: Int): String {
        var n = indexZeroBased + 1
        val sb = StringBuilder()
        while (n > 0) {
            val rem = (n - 1) % 26
            sb.append(('A'.code + rem).toChar())
            n = (n - 1) / 26
        }
        return sb.reverse().toString()
    }

    /**
     * Protezione anti CSV/Excel Formula Injection: evita che stringhe provenienti da descrizioni
     * bancarie vengano interpretate come formule eseguibili in Excel/Calc.
     */
    private fun preventFormulaInjection(raw: String): String {
        val cleaned = raw.replace(Regex("[\\u0000-\\u0008\\u000B\\u000C\\u000E-\\u001F]"), "")
        return if (cleaned.isNotEmpty() && cleaned[0] in charArrayOf('=', '+', '-', '@', '\t', '\r')) {
            "'$cleaned"
        } else {
            cleaned
        }
    }

    private fun escapeXml(s: String): String = buildString(s.length) {
        for (ch in s) {
            when (ch) {
                '&' -> append("&amp;")
                '<' -> append("&lt;")
                '>' -> append("&gt;")
                '"' -> append("&quot;")
                '\'' -> append("&apos;")
                else -> append(ch)
            }
        }
    }

    private fun writeEntry(zip: ZipOutputStream, name: String, content: String) {
        zip.putNextEntry(ZipEntry(name))
        zip.write(content.toByteArray(StandardCharsets.UTF_8))
        zip.closeEntry()
    }

    private fun contentTypesXml() = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/worksheets/sheet3.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
</Types>"""

    private fun rootRelsXml() = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>"""

    private fun workbookXml() = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="Riepilogo" sheetId="1" r:id="rId1"/>
    <sheet name="CashFlow" sheetId="2" r:id="rId2"/>
    <sheet name="Patrimonio" sheetId="3" r:id="rId3"/>
  </sheets>
</workbook>"""

    private fun workbookRelsXml() = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet3.xml"/>
  <Relationship Id="rId4" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>"""

    private fun stylesXml() = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="2">
    <numFmt numFmtId="164" formatCode="#,##0.00 &quot;€&quot;"/>
    <numFmt numFmtId="165" formatCode="#,##0"/>
  </numFmts>
  <fonts count="3">
    <font><sz val="11"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FF3A2F45"/><name val="Calibri"/></font>
    <font><b/><sz val="12"/><color rgb="FF3A2F45"/><name val="Calibri"/></font>
  </fonts>
  <fills count="4">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFA8D8B9"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFBE3A1"/></patternFill></fill>
  </fills>
  <borders count="1">
    <border><left/><right/><top/><bottom/><diagonal/></border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="6">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
    <xf numFmtId="0" fontId="2" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
    <xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
    <xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
    <xf numFmtId="164" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyNumberFormat="1"/>
  </cellXfs>
</styleSheet>"""
}
