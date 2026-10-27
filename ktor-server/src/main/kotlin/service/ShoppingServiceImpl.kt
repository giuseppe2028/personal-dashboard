package service

import Exception.ValidationException
import dto.CreateShoppingDto
import dto.ShoppingDto
import dto.ShoppingIngredientInput
import factory.toDto
import io.ktor.server.plugins.NotFoundException
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.slf4j.LoggerFactory
import repository.ShoppingRepository

class ShoppingServiceImpl(private val repository: ShoppingRepository) : ShoppingService {

    private val logger = LoggerFactory.getLogger(ShoppingServiceImpl::class.java)

    override fun getAllShoppingLists(): List<ShoppingDto> {
        logger.info("Fetching all shopping lists")
        return transaction {
            val lists = repository.findAll().map { it.toDto() }
            logger.info("Fetched {} shopping lists", lists.size)
            lists
        }
    }

    override fun getShoppingById(id: Int): ShoppingDto {
        logger.info("Fetching shopping list id={}", id)
        return transaction {
            val shopping = repository.findById(id) ?: run {
                logger.warn("Shopping list not found id={}", id)
                throw NotFoundException("Shopping list not found: $id")
            }
            shopping.toDto()
        }
    }

    override fun createShopping(dto: CreateShoppingDto): ShoppingDto {
        if (dto.name.isBlank()) {
            logger.warn("Create shopping rejected: blank name")
            throw ValidationException("Shopping list name is required")
        }
        logger.info("Creating shopping list name={}", dto.name)
        return transaction {
            val created = repository.save(dto).toDto()
            logger.info("Shopping list created id={} name={}", created.id, created.name)
            created
        }
    }

    override fun updateShopping(id: Int, name: String): ShoppingDto {
        if (name.isBlank()) {
            logger.warn("Update shopping rejected: blank name id={}", id)
            throw ValidationException("Shopping list name cannot be blank")
        }
        logger.info("Updating shopping list id={} newName={}", id, name)
        return transaction {
            repository.findById(id) ?: run {
                logger.warn("Shopping list not found for update id={}", id)
                throw NotFoundException("Shopping list not found: $id")
            }
            val updated = repository.update(id, name).toDto()
            logger.info("Shopping list updated id={}", id)
            updated
        }
    }

    override fun deleteShopping(id: Int) {
        logger.info("Deleting shopping list id={}", id)
        transaction {
            repository.findById(id) ?: run {
                logger.warn("Shopping list not found for delete id={}", id)
                throw NotFoundException("Shopping list not found: $id")
            }
            repository.delete(id)
        }
        logger.info("Shopping list deleted id={}", id)
    }

    override fun addIngredient(shoppingId: Int, input: ShoppingIngredientInput): ShoppingDto {
        logger.info("Adding ingredient to shopping list shoppingId={} ingredientId={}", shoppingId, input.ingredientId)
        return transaction {
            repository.findById(shoppingId) ?: run {
                logger.warn("Shopping list not found id={}", shoppingId)
                throw NotFoundException("Shopping list not found: $shoppingId")
            }
            val updated = repository.addIngredient(shoppingId, input).toDto()
            logger.info("Ingredient added shoppingId={} ingredientId={}", shoppingId, input.ingredientId)
            updated
        }
    }

    override fun removeIngredient(shoppingId: Int, ingredientId: Int) {
        logger.info("Removing ingredient from shopping list shoppingId={} ingredientId={}", shoppingId, ingredientId)
        transaction {
            repository.findById(shoppingId) ?: run {
                logger.warn("Shopping list not found id={}", shoppingId)
                throw NotFoundException("Shopping list not found: $shoppingId")
            }
            repository.removeIngredient(shoppingId, ingredientId)
        }
        logger.info("Ingredient removed shoppingId={} ingredientId={}", shoppingId, ingredientId)
    }

    override fun updateIngredient(shoppingId: Int, ingredientId: Int, input: ShoppingIngredientInput): ShoppingDto {
        logger.info("Updating ingredient shoppingId={} ingredientId={}", shoppingId, ingredientId)
        return transaction {
            repository.findById(shoppingId) ?: run {
                logger.warn("Shopping list not found id={}", shoppingId)
                throw NotFoundException("Shopping list not found: $shoppingId")
            }
            val updated = repository.updateIngredient(shoppingId, ingredientId, input).toDto()
            logger.info("Ingredient updated shoppingId={} ingredientId={}", shoppingId, ingredientId)
            updated
        }
    }

    override fun checkIngredient(shoppingId: Int, ingredientId: Int, checked: Boolean): ShoppingDto {
        logger.info("Setting checked={} shoppingId={} ingredientId={}", checked, shoppingId, ingredientId)
        return transaction {
            repository.findById(shoppingId) ?: run {
                logger.warn("Shopping list not found id={}", shoppingId)
                throw NotFoundException("Shopping list not found: $shoppingId")
            }
            val updated = repository.checkIngredient(shoppingId, ingredientId, checked).toDto()
            logger.info("Ingredient check updated shoppingId={} ingredientId={} checked={}", shoppingId, ingredientId, checked)
            updated
        }
    }
}
