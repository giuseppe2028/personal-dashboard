
package com.kotlin

import config.configureStatusPages
import controller.ingredientRoutes
import controller.mealRoutes
import di.configureDependencies
import io.ktor.server.application.*
import io.ktor.server.plugins.di.dependencies
import io.ktor.server.routing.routing
import service.IngredientService
import service.MealService

fun Application.module() {
    configureDependencies()
    configureStatusPages()
    val ingredientService: IngredientService by dependencies
    val mealService: MealService by dependencies
    routing {
        ingredientRoutes(ingredientService)
        mealRoutes(mealService);
    }
}