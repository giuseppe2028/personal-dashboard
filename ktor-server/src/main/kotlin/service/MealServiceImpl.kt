package service

import Exception.AlreadyExistsException
import Exception.ValidationException
import data.MealIngredientTable
import dto.CreateMealDto
import dto.MealDto
import dto.MealPromptPayload
import dto.RegisteredIngredientPrompt
import entity.MealIngredientEntity
import factory.toDto
import io.ktor.server.plugins.NotFoundException
import kotlinx.coroutines.Dispatchers
import kotlinx.serialization.json.Json
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.experimental.newSuspendedTransaction
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.slf4j.LoggerFactory
import repository.IngredientRepository
import repository.MealRepository

class MealServiceImpl(private val repository: MealRepository, private val ingredientRepository: IngredientRepository, private val geminiService: GeminiService) : MealService {

    private val logger = LoggerFactory.getLogger(MealService::class.java)

    override fun getAllMeals(): List<MealDto> = transaction {
        logger.info("Fetching all meals")
        val meals = repository.findAll().map { it.toDto() }
        logger.info("Fetched {} meals", meals.size)
        meals
    }

    override fun getMealById(id: Int): MealDto = transaction {
        logger.info("Fetching meal id={}", id)
        val meal = repository.findById(id) ?: run {
            logger.warn("Meal not found id={}", id)
            throw NotFoundException(id.toString())
        }
        meal.toDto()
    }

    override suspend fun createMeal(mealDto: CreateMealDto): MealDto {
        // 1. Validazione
        if (mealDto.name.isBlank()) {
            throw ValidationException("Meal name is required")
        }

        logger.info("Inserting meal request received: name={}", mealDto.name)

        if (repository.findByName(mealDto.name) != null) {
            throw AlreadyExistsException()
        }

        val requestedNames = mealDto.ingredients

        // 2. Recupera i dati degli ingredienti esistenti
        // e costruisci il payload per Gemini.
        val registeredIngredients = if (requestedNames.isNotEmpty()) {
            ingredientRepository.findIngredientInList(requestedNames)
        } else {
            emptyList()
        }

        val promptPayload = MealPromptPayload(
            name = mealDto.name,
            description = mealDto.description ?: "",
            ingredients = mealDto.ingredients,
            registeredIngredients = registeredIngredients.map {
                RegisteredIngredientPrompt(
                    id = it.id.value,
                    name = it.name,
                    kcal = it.kcal,
                    protein = it.protein,
                    fat = it.fat,
                    carbs = it.carb
                )
            }
        )

        logger.info("Calling Gemini for meal generation name={}", mealDto.name)
        val messageString = Json.encodeToString(promptPayload)
        val generatedData = geminiService.interactWithGemini(messageString)
        logger.info("Gemini response received meal={} ingredients={}", generatedData.name, generatedData.ingredients.size)

        // 4. Persistenza nella stessa transazione
        val createdMealId = newSuspendedTransaction(Dispatchers.IO) {

            // Ricarica le entità dentro la transazione corrente.
            val existingIngredients = if (requestedNames.isNotEmpty()) {
                ingredientRepository.findIngredientInList(requestedNames)
            } else {
                emptyList()
            }

            val mealEntity = MealDto(
                id = 0,
                name = generatedData.name,
                description = generatedData.description ?: "",
                kcal = generatedData.kcal,
                protein = generatedData.protein,
                cookingTime = generatedData.cookingTime,
                fat = generatedData.fat,
                carb = generatedData.carb,
                preparation = generatedData.preparation,
                ingredients = emptyList()
            )

            val createdMeal = repository.saveMeal(mealEntity)

            val createdIngredients =
                ingredientRepository.saveAll(generatedData.newIngredients)

            // Evita duplicati se un ingrediente è già registrato.
            val allIngredients = (existingIngredients + createdIngredients)
                .distinctBy { it.id.value }

            allIngredients.forEach { ingredient ->
                val generatedIngredient = generatedData.newIngredients.find {
                    it.name.equals(ingredient.name, ignoreCase = true)
                }
                val alreadyExistIngredients = generatedData.ingredients.find {
                    it.name.equals(ingredient.name, ignoreCase = true)
                }


                // Non creare associazioni senza dati validi.
                if (generatedIngredient != null && alreadyExistIngredients != null) {
                    throw ValidationException(
                        "Errore di logica nel database"
                    )
                }

                if (generatedIngredient == null && alreadyExistIngredients == null) {
                    throw ValidationException(
                        "Entrambi gli ingredienti non possono essere null"
                    )
                }

                MealIngredientEntity.new {
                    meal = createdMeal
                    this.ingredient = ingredient
                    quantity = (generatedIngredient?.quantity ?: alreadyExistIngredients?.quantity)?: throw ValidationException("Errore, entrambi le quantity sono null")
                    unityOfMeasure = (generatedIngredient?.unit ?: alreadyExistIngredients?.unit)?: throw ValidationException("Errore, entrambe le unit sono null")
                }
            }

            createdMeal.id.value
        }

        logger.info("Meal created successfully id={} name={}", createdMealId, mealDto.name)
        // 5. Recupera il pasto appena creato
        return getMealById(createdMealId)
    }

    override fun updateMeal(id: Int, mealDto: MealDto): MealDto = transaction {
        logger.info("Updating meal id={}", id)
        val update = repository.update(id, mealDto)
        logger.info("Meal updated id={}", id)
        update.toDto()
    }

    override fun deleteMeal(id: Int) {
        logger.info("Deleting meal id={}", id)
        repository.delete(id)
        logger.info("Meal deleted id={}", id)
    }

}