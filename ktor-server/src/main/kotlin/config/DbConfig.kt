package config


import data.IngredientTable
import org.jetbrains.exposed.v1.jdbc.Database
import org.jetbrains.exposed.v1.jdbc.SchemaUtils
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import java.io.File

object DatabaseFactory {

    fun init(): Database {
        val dbPath = System.getenv("SQLITE_DB_PATH")
            ?: "data/ingredients.db"

        val dbFile = File(dbPath).absoluteFile
        dbFile.parentFile?.mkdirs()

        val database = Database.connect(
            url = "jdbc:sqlite:${dbFile.path}",
            driver = "org.sqlite.JDBC"
        )

        transaction(database) {
            SchemaUtils.create(IngredientTable)
        }

        return database
    }
}