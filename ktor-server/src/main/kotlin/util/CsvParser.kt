package util

import dto.CsvData
import org.apache.commons.csv.CSVFormat
import java.io.ByteArrayInputStream
import java.io.InputStreamReader
import java.nio.charset.StandardCharsets

object CsvParser {

    fun parse(content: ByteArray): CsvData {

        val reader = InputStreamReader(
            ByteArrayInputStream(content),
            StandardCharsets.UTF_8
        )

        val csvFormat = CSVFormat.DEFAULT.builder()
            .setHeader()
            .setSkipHeaderRecord(true)
            .setIgnoreEmptyLines(true)
            .setTrim(true)
            .get()

        val headers: List<String>
        val rows = mutableListOf<Map<String, String>>()

        csvFormat.parse(reader).use { csv ->

            headers = csv.headerNames

            for (record in csv) {

                val row = headers.associateWith { header ->
                    record.get(header)
                }

                rows.add(row)
            }
        }

        return CsvData(
            headers = headers,
            rows = rows
        )
    }
}