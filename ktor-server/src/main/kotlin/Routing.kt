
package com.kotlin

import config.configureCORS
import config.configureLogging
import config.configureStatusPages
import controller.ingredientRoutes
import controller.mealRoutes
import controller.shoppingRoutes
import di.configureDependencies
import io.ktor.server.application.*
import io.ktor.server.plugins.di.dependencies
import io.ktor.server.routing.routing
import service.IngredientService
import service.MealService
import service.ShoppingService

fun Application.module() {
    configureDependencies()
    configureLogging()
    configureStatusPages()
    configureCORS()
    val ingredientService: IngredientService by dependencies
    val mealService: MealService by dependencies
    val shoppingService: ShoppingService by dependencies
    routing {
        ingredientRoutes(ingredientService)
        mealRoutes(mealService)
        shoppingRoutes(shoppingService)
    }
}