package dto

data class CsvData(
    val headers: List<String>,
    val rows: List<Map<String, String>>
)