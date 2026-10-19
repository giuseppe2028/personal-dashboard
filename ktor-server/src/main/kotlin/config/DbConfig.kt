package config


import data.IngredientTable
import data.MealIngredientTable
import data.MealTable
import data.ShoppingIngredientTable
import data.ShoppingTable
import org.jetbrains.exposed.v1.jdbc.Database
import org.jetbrains.exposed.v1.jdbc.SchemaUtils
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import java.io.File

object DatabaseFactory {

    fun init(): Database {
        val dbPath = System.getenv("SQLITE_DB_PATH")
            ?: "ktor-server/data/db.db"

        val dbFile = File(dbPath).absoluteFile
        dbFile.parentFile?.mkdirs()

        val database = Database.connect(
            url = "jdbc:sqlite:${dbFile.path}",
            driver = "org.sqlite.JDBC"
        )

        transaction(database) {
            SchemaUtils.create(IngredientTable)
            SchemaUtils.create(MealTable)
            SchemaUtils.create(MealIngredientTable)
            SchemaUtils.create(ShoppingTable)
            SchemaUtils.create(ShoppingIngredientTable)
        }

        return database
    }
}