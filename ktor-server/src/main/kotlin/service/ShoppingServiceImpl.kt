package service

import Exception.ValidationException
import dto.CreateShoppingDto
import dto.ShoppingDto
import dto.ShoppingIngredientInput
import factory.toDto
import io.ktor.server.plugins.NotFoundException
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import repository.ShoppingRepository

class ShoppingServiceImpl(private val repository: ShoppingRepository) : ShoppingService {

    override fun getAllShoppingLists(): List<ShoppingDto> = transaction {
        repository.findAll().map { it.toDto() }
    }

    override fun getShoppingById(id: Int): ShoppingDto = transaction {
        val shopping = repository.findById(id) ?: throw NotFoundException("Shopping list not found: $id")
        shopping.toDto()
    }

    override fun createShopping(dto: CreateShoppingDto): ShoppingDto {
        if (dto.name.isBlank()) {
            throw ValidationException("Shopping list name is required")
        }
        return transaction {
            repository.save(dto).toDto()
        }
    }

    override fun updateShopping(id: Int, name: String): ShoppingDto {
        if (name.isBlank()) {
            throw ValidationException("Shopping list name cannot be blank")
        }
        return transaction {
            repository.findById(id) ?: throw NotFoundException("Shopping list not found: $id")
            repository.update(id, name).toDto()
        }
    }

    override fun deleteShopping(id: Int) {
        transaction {
            repository.findById(id) ?: throw NotFoundException("Shopping list not found: $id")
            repository.delete(id)
        }
    }

    override fun addIngredient(shoppingId: Int, input: ShoppingIngredientInput): ShoppingDto = transaction {
        repository.findById(shoppingId) ?: throw NotFoundException("Shopping list not found: $shoppingId")
        repository.addIngredient(shoppingId, input).toDto()
    }

    override fun removeIngredient(shoppingId: Int, ingredientId: Int) = transaction {
        repository.findById(shoppingId) ?: throw NotFoundException("Shopping list not found: $shoppingId")
        repository.removeIngredient(shoppingId, ingredientId)
    }

    override fun updateIngredient(shoppingId: Int, ingredientId: Int, input: ShoppingIngredientInput): ShoppingDto =
        transaction {
            repository.findById(shoppingId) ?: throw NotFoundException("Shopping list not found: $shoppingId")
            repository.updateIngredient(shoppingId, ingredientId, input).toDto()
        }

    override fun checkIngredient(shoppingId: Int, ingredientId: Int, checked: Boolean): ShoppingDto = transaction {
        repository.findById(shoppingId) ?: throw NotFoundException("Shopping list not found: $shoppingId")
        repository.checkIngredient(shoppingId, ingredientId, checked).toDto()
    }
}
