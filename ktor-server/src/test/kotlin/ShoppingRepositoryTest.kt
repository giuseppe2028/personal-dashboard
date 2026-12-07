package com.kotlin

import data.IngredientTable
import data.ShoppingIngredientTable
import data.ShoppingTable
import dto.CreateShoppingDto
import dto.ShoppingIngredientInput
import entity.IngredientEntity
import entity.ShoppingEntity
import entity.ShoppingIngredientEntity
import factory.toDto
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import repository.ShoppingRepositoryImpl
import java.io.File
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

class ShoppingRepositoryTest {

    private lateinit var repo: ShoppingRepositoryImpl

    @BeforeTest
    fun setUp() {
        TestDb.setup()
        repo = ShoppingRepositoryImpl()
    }

    // ── helpers ──────────────────────────────────────────────────────────────

    private fun insertIngredient(name: String = "Pomodori"): Int = transaction {
        IngredientEntity.new {
            this.name = name
            kcal = 20
            protein = 1.0
            fat = 0.2
            carb = 4.0
            default = true
        }.id.value
    }

    private fun makeInput(ingredientId: Int) = ShoppingIngredientInput(
        ingredientId = ingredientId,
        quantity = 2,
        unityOfMeasure = "kg",
        default = false,
        checked = false,
    )

    // ── findAll / findById ────────────────────────────────────────────────────

    @Test
    fun `findAll returns empty list when no shopping lists exist`() {
        val result = repo.findAll()
        assertTrue(result.isEmpty())
    }

    @Test
    fun `save persists a shopping list with no items`() {
        val dto = CreateShoppingDto(name = "Spesa della settimana")
        val entity = repo.save(dto)
        assertEquals("Spesa della settimana", entity.name)
    }

    @Test
    fun `findById returns null for unknown id`() {
        val result = repo.findById(999)
        assertNull(result)
    }

    @Test
    fun `findById returns the correct entity`() {
        val dto = CreateShoppingDto(name = "Lista A")
        val saved = repo.save(dto)
        val found = repo.findById(saved.id.value)
        assertNotNull(found)
        assertEquals("Lista A", found.name)
    }

    @Test
    fun `findAll returns all persisted lists`() {
        repo.save(CreateShoppingDto("Lista 1"))
        repo.save(CreateShoppingDto("Lista 2"))
        assertEquals(2, repo.findAll().size)
    }

    // ── save with items ───────────────────────────────────────────────────────

    @Test
    fun `save persists a shopping list with ingredients`() {
        val ingId = insertIngredient()
        val dto = CreateShoppingDto(
            name = "Spesa con ingredienti",
            items = listOf(makeInput(ingId))
        )
        val saved = repo.save(dto)
        val items = transaction { saved.shoppingIngredients.toList() }
        assertEquals(1, items.size)
        assertEquals(2, items[0].quantity)
        assertEquals("kg", items[0].unityOfMeasure)
    }

    // ── update ────────────────────────────────────────────────────────────────

    @Test
    fun `update changes the name of a shopping list`() {
        val saved = repo.save(CreateShoppingDto("Vecchio nome"))
        val updated = repo.update(saved.id.value, "Nuovo nome")
        assertEquals("Nuovo nome", updated.name)
    }

    // ── delete ────────────────────────────────────────────────────────────────

    @Test
    fun `delete removes the shopping list and its items`() {
        val ingId = insertIngredient()
        val saved = repo.save(
            CreateShoppingDto("Da eliminare", items = listOf(makeInput(ingId)))
        )
        val id = saved.id.value
        repo.delete(id)
        assertNull(repo.findById(id))
        // verify join-table rows were also deleted
        val itemCount = transaction {
            ShoppingIngredientEntity
                .find { ShoppingIngredientTable.shopping eq id }
                .count()
        }
        assertEquals(0L, itemCount)
    }

    // ── addIngredient ─────────────────────────────────────────────────────────

    @Test
    fun `addIngredient appends a row to the join table`() {
        val ingId = insertIngredient()
        val saved = repo.save(CreateShoppingDto("Lista vuota"))
        val updated = repo.addIngredient(saved.id.value, makeInput(ingId))
        val itemIds = transaction { updated.shoppingIngredients.map { it.ingredient.id.value } }
        assertEquals(1, itemIds.size)
        assertEquals(ingId, itemIds[0])
    }

    // ── removeIngredient ──────────────────────────────────────────────────────

    @Test
    fun `removeIngredient deletes only the targeted join-table row`() {
        val ingId1 = insertIngredient("Carote")
        val ingId2 = insertIngredient("Cipolle")
        val saved = repo.save(CreateShoppingDto("Lista multi",
            items = listOf(makeInput(ingId1), makeInput(ingId2))))
        val shoppingId = saved.id.value

        repo.removeIngredient(shoppingId, ingId1)

        val remainingIds = transaction {
            ShoppingEntity.findById(shoppingId)!!.shoppingIngredients.map { it.ingredient.id.value }
        }
        assertEquals(1, remainingIds.size)
        assertEquals(ingId2, remainingIds[0])
    }

    // ── updateIngredient ──────────────────────────────────────────────────────

    @Test
    fun `updateIngredient modifies quantity and unit`() {
        val ingId = insertIngredient()
        val saved = repo.save(CreateShoppingDto("Lista", items = listOf(makeInput(ingId))))
        val newInput = makeInput(ingId).copy(quantity = 5, unityOfMeasure = "pz")
        val updated = repo.updateIngredient(saved.id.value, ingId, newInput)
        val item = transaction { updated.shoppingIngredients.first() }
        assertEquals(5, item.quantity)
        assertEquals("pz", item.unityOfMeasure)
    }

    // ── checkIngredient ───────────────────────────────────────────────────────

    @Test
    fun `checkIngredient sets checked flag to true`() {
        val ingId = insertIngredient()
        val saved = repo.save(CreateShoppingDto("Lista check", items = listOf(makeInput(ingId))))
        val updated = repo.checkIngredient(saved.id.value, ingId, true)
        val item = transaction { updated.shoppingIngredients.first() }
        assertTrue(item.checked)
    }

    @Test
    fun `checkIngredient sets checked flag back to false`() {
        val ingId = insertIngredient()
        val saved = repo.save(CreateShoppingDto("Lista uncheck",
            items = listOf(makeInput(ingId).copy(checked = true))))
        val updated = repo.checkIngredient(saved.id.value, ingId, false)
        val item = transaction { updated.shoppingIngredients.first() }
        assertEquals(false, item.checked)
    }
}
