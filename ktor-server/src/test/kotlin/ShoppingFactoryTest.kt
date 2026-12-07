package com.kotlin

import dto.CreateShoppingDto
import dto.ShoppingIngredientInput
import entity.IngredientEntity
import factory.toDto
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import repository.ShoppingRepositoryImpl
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse

class ShoppingFactoryTest {

    private lateinit var repo: ShoppingRepositoryImpl

    @BeforeTest
    fun setUp() {
        TestDb.setup()
        repo = ShoppingRepositoryImpl()
    }

    private fun insertIngredient(name: String = "Mozzarella"): Int = transaction {
        IngredientEntity.new {
            this.name = name
            kcal = 280
            protein = 18.0
            fat = 22.0
            carb = 2.0
            default = false
        }.id.value
    }

    @Test
    fun `ShoppingEntity toDto maps all fields correctly`() {
        val ingId = insertIngredient()
        val entity = repo.save(
            CreateShoppingDto(
                name = "Pizza night",
                items = listOf(ShoppingIngredientInput(ingId, 2, "pz", default = true, checked = false))
            )
        )
        val dto = transaction { entity.toDto() }

        assertEquals(entity.id.value, dto.id)
        assertEquals("Pizza night", dto.name)
        assertEquals(1, dto.items.size)

        val item = dto.items[0]
        assertEquals(2, item.quantity)
        assertEquals("pz", item.unityOfMeasure)
        assertEquals(true, item.default)
        assertFalse(item.checked)
        assertEquals(ingId, item.ingredient.id)
        assertEquals("Mozzarella", item.ingredient.name)
    }

    @Test
    fun `ShoppingDto with no items has empty list`() {
        val entity = repo.save(CreateShoppingDto("Lista vuota"))
        val dto = transaction { entity.toDto() }
        assertEquals(0, dto.items.size)
    }

    @Test
    fun `ShoppingIngredientDto embeds full IngredientDto`() {
        val ingId = insertIngredient("Basilico")
        val entity = repo.save(
            CreateShoppingDto("Test DTO", items = listOf(ShoppingIngredientInput(ingId, 1, "mazzo")))
        )
        val dto = transaction { entity.toDto() }

        val ingredientDto = dto.items[0].ingredient
        assertEquals(ingId, ingredientDto.id)
        assertEquals("Basilico", ingredientDto.name)
        assertEquals(280, ingredientDto.kcal)
    }
}
