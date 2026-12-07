package com.kotlin

import dto.CreateShoppingDto
import dto.ShoppingIngredientInput
import entity.IngredientEntity
import io.ktor.server.plugins.NotFoundException
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import repository.ShoppingRepositoryImpl
import service.ShoppingServiceImpl
import Exception.ValidationException
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertTrue

class ShoppingServiceTest {

    private lateinit var service: ShoppingServiceImpl

    @BeforeTest
    fun setUp() {
        TestDb.setup()
        service = ShoppingServiceImpl(ShoppingRepositoryImpl())
    }

    // ── helpers ───────────────────────────────────────────────────────────────

    private fun insertIngredient(name: String = "Pane"): Int = transaction {
        IngredientEntity.new {
            this.name = name
            kcal = 250
            protein = 8.0
            fat = 1.0
            carb = 50.0
            default = true
        }.id.value
    }

    private fun makeInput(ingredientId: Int, qty: Int = 1) = ShoppingIngredientInput(
        ingredientId = ingredientId,
        quantity = qty,
        unityOfMeasure = "pz",
    )

    // ── getAllShoppingLists ────────────────────────────────────────────────────

    @Test
    fun `getAllShoppingLists returns empty list initially`() {
        assertTrue(service.getAllShoppingLists().isEmpty())
    }

    @Test
    fun `getAllShoppingLists returns all created lists`() {
        service.createShopping(CreateShoppingDto("A"))
        service.createShopping(CreateShoppingDto("B"))
        assertEquals(2, service.getAllShoppingLists().size)
    }

    // ── createShopping ────────────────────────────────────────────────────────

    @Test
    fun `createShopping persists and returns dto`() {
        val dto = service.createShopping(CreateShoppingDto("Supermercato"))
        assertEquals("Supermercato", dto.name)
        assertTrue(dto.items.isEmpty())
    }

    @Test
    fun `createShopping with items embeds ingredients in response`() {
        val ingId = insertIngredient()
        val dto = service.createShopping(
            CreateShoppingDto("Con ingredienti", items = listOf(makeInput(ingId)))
        )
        assertEquals(1, dto.items.size)
        assertEquals(ingId, dto.items[0].ingredient.id)
    }

    @Test
    fun `createShopping throws ValidationException for blank name`() {
        assertFailsWith<ValidationException> {
            service.createShopping(CreateShoppingDto("   "))
        }
    }

    // ── getShoppingById ───────────────────────────────────────────────────────

    @Test
    fun `getShoppingById returns correct dto`() {
        val created = service.createShopping(CreateShoppingDto("Lista trovata"))
        val found = service.getShoppingById(created.id)
        assertEquals("Lista trovata", found.name)
        assertEquals(created.id, found.id)
    }

    @Test
    fun `getShoppingById throws NotFoundException for unknown id`() {
        assertFailsWith<NotFoundException> {
            service.getShoppingById(9999)
        }
    }

    // ── updateShopping ────────────────────────────────────────────────────────

    @Test
    fun `updateShopping changes the name`() {
        val created = service.createShopping(CreateShoppingDto("Vecchio"))
        val updated = service.updateShopping(created.id, "Nuovo")
        assertEquals("Nuovo", updated.name)
    }

    @Test
    fun `updateShopping throws ValidationException for blank name`() {
        val created = service.createShopping(CreateShoppingDto("Valido"))
        assertFailsWith<ValidationException> {
            service.updateShopping(created.id, "")
        }
    }

    @Test
    fun `updateShopping throws NotFoundException for unknown id`() {
        assertFailsWith<NotFoundException> {
            service.updateShopping(9999, "X")
        }
    }

    // ── deleteShopping ────────────────────────────────────────────────────────

    @Test
    fun `deleteShopping removes the list`() {
        val created = service.createShopping(CreateShoppingDto("Da cancellare"))
        service.deleteShopping(created.id)
        assertFailsWith<NotFoundException> {
            service.getShoppingById(created.id)
        }
    }

    @Test
    fun `deleteShopping throws NotFoundException for unknown id`() {
        assertFailsWith<NotFoundException> {
            service.deleteShopping(9999)
        }
    }

    // ── addIngredient ─────────────────────────────────────────────────────────

    @Test
    fun `addIngredient appends ingredient to the list`() {
        val created = service.createShopping(CreateShoppingDto("Lista addizione"))
        val ingId = insertIngredient("Latte")
        val updated = service.addIngredient(created.id, makeInput(ingId))
        assertEquals(1, updated.items.size)
        assertEquals(ingId, updated.items[0].ingredient.id)
    }

    @Test
    fun `addIngredient throws NotFoundException for unknown shopping id`() {
        val ingId = insertIngredient()
        assertFailsWith<NotFoundException> {
            service.addIngredient(9999, makeInput(ingId))
        }
    }

    // ── removeIngredient ──────────────────────────────────────────────────────

    @Test
    fun `removeIngredient removes ingredient from the list`() {
        val ingId = insertIngredient("Burro")
        val created = service.createShopping(
            CreateShoppingDto("Lista rimozione", items = listOf(makeInput(ingId)))
        )
        service.removeIngredient(created.id, ingId)
        val afterRemoval = service.getShoppingById(created.id)
        assertTrue(afterRemoval.items.isEmpty())
    }

    @Test
    fun `removeIngredient throws NotFoundException for unknown shopping id`() {
        assertFailsWith<NotFoundException> {
            service.removeIngredient(9999, 1)
        }
    }

    // ── updateIngredient ──────────────────────────────────────────────────────

    @Test
    fun `updateIngredient changes quantity and unit`() {
        val ingId = insertIngredient("Farina")
        val created = service.createShopping(
            CreateShoppingDto("Lista aggiornamento", items = listOf(makeInput(ingId, qty = 1)))
        )
        val newInput = ShoppingIngredientInput(ingId, 3, "kg")
        val updated = service.updateIngredient(created.id, ingId, newInput)
        assertEquals(3, updated.items[0].quantity)
        assertEquals("kg", updated.items[0].unityOfMeasure)
    }

    @Test
    fun `updateIngredient throws NotFoundException for unknown shopping id`() {
        assertFailsWith<NotFoundException> {
            service.updateIngredient(9999, 1, makeInput(1))
        }
    }

    // ── checkIngredient ───────────────────────────────────────────────────────

    @Test
    fun `checkIngredient marks ingredient as checked`() {
        val ingId = insertIngredient("Zucchero")
        val created = service.createShopping(
            CreateShoppingDto("Lista check", items = listOf(makeInput(ingId)))
        )
        val updated = service.checkIngredient(created.id, ingId, true)
        assertTrue(updated.items[0].checked)
    }

    @Test
    fun `checkIngredient unchecks ingredient`() {
        val ingId = insertIngredient("Sale")
        val input = ShoppingIngredientInput(ingId, 1, "g", checked = true)
        val created = service.createShopping(
            CreateShoppingDto("Lista uncheck", items = listOf(input))
        )
        val updated = service.checkIngredient(created.id, ingId, false)
        assertEquals(false, updated.items[0].checked)
    }

    @Test
    fun `checkIngredient throws NotFoundException for unknown shopping id`() {
        assertFailsWith<NotFoundException> {
            service.checkIngredient(9999, 1, true)
        }
    }
}
