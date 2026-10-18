package service

import Exception.AlreadyExistsException
import Exception.ValidationException
import dto.CreateMealDto
import dto.MealDto
import dto.MealPromptPayload
import dto.RegisteredIngredientPrompt
import entity.MealIngredientEntity
import factory.toDto
import io.ktor.server.plugins.NotFoundException
import kotlinx.coroutines.Dispatchers
import kotlinx.serialization.json.Json
import org.jetbrains.exposed.v1.jdbc.transactions.experimental.newSuspendedTransaction
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.slf4j.LoggerFactory
import repository.IngredientRepository
import repository.MealRepository

class MealServiceImpl(private val repository: MealRepository, private val ingredientRepository: IngredientRepository, private val geminiService: GeminiService) : MealService {

    private val logger = LoggerFactory.getLogger(MealService::class.java)

    override fun getAllMeals(): List<MealDto> = transaction {
        repository.findAll().map {
            it.toDto()
        }
    }

    override fun getMealById(id: Int): MealDto = transaction {
        val meal = repository.findById(id) ?: throw NotFoundException(id.toString())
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

        // 3. Gemini fuori dalla transazione
        val messageString = Json.encodeToString(promptPayload)
        val generatedData = geminiService.interactWithGemini(messageString)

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
                val generatedIngredient = generatedData.ingredients.find {
                    it.name.equals(ingredient.name, ignoreCase = true)
                }

                // Non creare associazioni senza dati validi.
                if (generatedIngredient == null) {
                    throw ValidationException(
                        "Missing generated data for ingredient: ${ingredient.name}"
                    )
                }

                MealIngredientEntity.new {
                    meal = createdMeal
                    this.ingredient = ingredient
                    quantity = generatedIngredient.quantity ?: 0.0
                    unityOfMeasure = generatedIngredient.unit ?: ""
                }
            }

            createdMeal.id.value
        }

        // 5. Recupera il pasto appena creato
        return getMealById(createdMealId)
    }

    override fun updateMeal(id: Int, mealDto: MealDto): MealDto = transaction {
        val update = repository.update(id, mealDto)
        update.toDto()
    }

    override fun deleteMeal(id: Int) {
        repository.delete(id)
    }

}