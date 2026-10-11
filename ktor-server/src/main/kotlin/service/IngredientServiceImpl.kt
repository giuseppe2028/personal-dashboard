package service

import Exception.AlreadyExistsException
import dto.IngredientDto
import entity.IngredientEntity
import factory.IngredientFactory
import io.ktor.server.plugins.NotFoundException
import repository.IngredientRepository

class IngredientServiceImpl(private val repository: IngredientRepository): IngredientService {
    override fun getAllIngredients(): List<IngredientDto> {
        val ingredientDto = repository.findAll().map {
            IngredientFactory.fromEntity(it)
        }
        return ingredientDto
    }

    override fun getIngredientById(id: Int): IngredientDto {
        val ingredient = repository.findById(id) ?: throw NotFoundException(id.toString());
        return IngredientFactory.fromEntity(ingredient);
    }

    override fun createIngredient(dto: IngredientDto): IngredientDto {
        if(repository.findByName(dto.name) != null) throw AlreadyExistsException()
        val ingredientEntity= repository.save(IngredientFactory.fromDto(dto));
        return IngredientFactory.fromEntity(ingredientEntity)
    }

    override fun updateIngredient(id:Int,dto: IngredientDto): IngredientDto {
        val ingredientEntity= repository.update(id,IngredientFactory.fromDto(dto)) ?: throw NotFoundException(id.toString());
        return IngredientFactory.fromEntity(ingredientEntity)
    }

    override fun deleteIngredient(id: Int): Boolean {
        repository.delete(id);
        return true;
    }

}