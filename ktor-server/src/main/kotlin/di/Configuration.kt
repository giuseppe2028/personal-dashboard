package di

import config.DatabaseFactory
import io.ktor.server.application.Application
import io.ktor.server.plugins.di.dependencies
import org.jetbrains.exposed.v1.jdbc.Database
import repository.IngredientRepository
import repository.IngredientRepositoryImpl
import service.IngredientService
import service.IngredientServiceImpl

fun Application.configureDependencies() {
    val database = DatabaseFactory.init()
    dependencies {
        provide<Database> { database }
        provide<IngredientRepository>(IngredientRepositoryImpl::class)
        provide<IngredientService>(IngredientServiceImpl::class)
    }
}