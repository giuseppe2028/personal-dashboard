package com.kotlin

import data.BalanceTable
import data.CashFlowTable
import data.IngredientTable
import data.MealIngredientTable
import data.MealTable
import data.ShoppingIngredientTable
import data.ShoppingTable
import data.UserTable
import org.jetbrains.exposed.v1.jdbc.Database
import org.jetbrains.exposed.v1.jdbc.SchemaUtils
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import java.io.File

/** Utility reusable across all test classes. */
object TestDb {

    /**
     * Creates a fresh SQLite temp-file database with all tables and returns it.
     * Each call produces an isolated DB so tests don't interfere with each other.
     */
    fun setup(): Database {
        val tempFile = File.createTempFile("testdb_shopping", ".db")
        tempFile.deleteOnExit()
        val db = Database.connect("jdbc:sqlite:${tempFile.absolutePath}", "org.sqlite.JDBC")
        transaction(db) {
            SchemaUtils.create(
                IngredientTable,
                MealTable,
                MealIngredientTable,
                ShoppingTable,
                ShoppingIngredientTable,
                CashFlowTable,
                BalanceTable,
                UserTable,
            )
        }
        return db
    }
}
