package service

import Exception.AlreadyExistsException
import dto.IngredientDto
import dto.UpdateIngredientDto
import factory.toDto
import io.ktor.server.plugins.NotFoundException
import org.slf4j.LoggerFactory
import repository.IngredientRepository

class IngredientServiceImpl(private val repository: IngredientRepository): IngredientService {

    private val logger = LoggerFactory.getLogger(IngredientServiceImpl::class.java)

    override fun getAllIngredients(): List<IngredientDto> {
        logger.info("Fetching all ingredients")
        val ingredientDto = repository.findAll().map { it.toDto() }
        logger.info("Fetched {} ingredients", ingredientDto.size)
        return ingredientDto
    }

    override fun getIngredientById(id: Int): IngredientDto {
        logger.info("Fetching ingredient id={}", id)
        val ingredient = repository.findById(id) ?: run {
            logger.warn("Ingredient not found id={}", id)
            throw NotFoundException(id.toString())
        }
        return ingredient.toDto()
    }

    override fun createIngredient(dto: IngredientDto): IngredientDto {
        logger.info("Creating ingredient name={}", dto.name)
        if (repository.findByName(dto.name) != null) {
            logger.warn("Ingredient already exists name={}", dto.name)
            throw AlreadyExistsException()
        }
        val ingredientEntity = repository.save(dto)
        logger.info("Ingredient created id={} name={}", ingredientEntity.id.value, dto.name)
        return ingredientEntity.toDto()
    }

    override fun updateIngredient(id: Int, dto: IngredientDto): IngredientDto {
        logger.info("Updating ingredient id={}", id)
        val ingredientEntity = repository.update(id, dto) ?: run {
            logger.warn("Ingredient not found for update id={}", id)
            throw NotFoundException(id.toString())
        }
        logger.info("Ingredient updated id={}", id)
        return ingredientEntity.toDto()
    }

    override fun updateIngredientPartial(id: Int, patch: UpdateIngredientDto): IngredientDto {
        logger.info("Partially updating ingredient id={}", id)
        val ingredientEntity = repository.updatePartial(id, patch) ?: run {
            logger.warn("Ingredient not found for partial update id={}", id)
            throw NotFoundException(id.toString())
        }
        logger.info("Ingredient partially updated id={}", id)
        return ingredientEntity.toDto()
    }

    override fun deleteIngredient(id: Int): Boolean {
        logger.info("Deleting ingredient id={}", id)
        repository.delete(id)
        logger.info("Ingredient deleted id={}", id)
        return true
    }
}