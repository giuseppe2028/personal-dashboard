package service

import Exception.AlreadyExistsException
import dto.IngredientDto
import factory.toDto
import io.ktor.server.plugins.NotFoundException
import repository.IngredientRepository

class IngredientServiceImpl(private val repository: IngredientRepository): IngredientService {
    override fun getAllIngredients(): List<IngredientDto> {
        val ingredientDto = repository.findAll().map {
            it.toDto()
        }
        return ingredientDto
    }

    override fun getIngredientById(id: Int): IngredientDto {
        val ingredient = repository.findById(id) ?: throw NotFoundException(id.toString());
        return ingredient.toDto();
    }

    override fun createIngredient(dto: IngredientDto): IngredientDto {
        if(repository.findByName(dto.name) != null) throw AlreadyExistsException()
        val ingredientEntity= repository.save(dto);
        return ingredientEntity.toDto()
    }

    override fun updateIngredient(id:Int,dto: IngredientDto): IngredientDto {
        val ingredientEntity= repository.update(id,dto) ?: throw NotFoundException(id.toString());
        return ingredientEntity.toDto();
    }

    override fun deleteIngredient(id: Int): Boolean {
        repository.delete(id);
        return true;
    }

}