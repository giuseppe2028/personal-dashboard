package di

import config.AiConfig
import config.DatabaseFactory
import config.JwtConfig
import connector.GeminiConnector
import io.ktor.server.application.Application
import io.ktor.server.plugins.di.dependencies
import org.jetbrains.exposed.v1.jdbc.Database
import org.slf4j.LoggerFactory
import repository.BalanceRepository
import repository.CashFlowRepository
import repository.IngredientRepository
import repository.IngredientRepositoryImpl
import repository.MealRepository
import repository.MealRepositoryImpl
import repository.ShoppingRepository
import repository.ShoppingRepositoryImpl
import repository.UserRepository
import service.AuthService
import service.BalanceService
import service.BalanceServiceImpl
import service.CashFlowAiService
import service.CashFlowClassifier
import service.CashFlowService
import service.CashFlowServiceImpl
import service.GeminiService
import service.IngredientService
import service.IngredientServiceImpl
import service.MealService
import service.MealServiceImpl
import service.ShoppingService
import service.ShoppingServiceImpl

private val logger = LoggerFactory.getLogger("di.Configuration")
private const val DEV_FALLBACK_JWT_SECRET = "dev-only-jwt-secret-change-in-production-32chars"

fun Application.configureDependencies() {
    val aiConfig = AiConfig(
        apiKey = environment.config
            .property("ai.apiKey")
            .getString(),
        model = environment.config
            .property("ai.model")
            .getString()
    )

    val configuredJwtSecret = environment.config
        .propertyOrNull("jwt.secret")
        ?.getString()
        ?.trim()
        ?.takeIf { it.isNotBlank() }

    val isProduction = !System.getenv("DATABASE_URL").isNullOrBlank() ||
        System.getenv("FORCE_HTTPS")?.equals("true", ignoreCase = true) == true

    val jwtSecret = when {
        isProduction && (
            configuredJwtSecret == null ||
                configuredJwtSecret.length < 32 ||
                configuredJwtSecret == DEV_FALLBACK_JWT_SECRET
            ) -> {
            error("SECURITY ERROR: JWT_SECRET must be configured with at least 32 random characters in production!")
        }
        configuredJwtSecret != null -> configuredJwtSecret
        else -> {
            logger.warn("JWT_SECRET is not set! Falling back to local development secret.")
            DEV_FALLBACK_JWT_SECRET
        }
    }

    val jwtConfig = JwtConfig(
        secret = jwtSecret,
        issuer = environment.config.propertyOrNull("jwt.issuer")?.getString() ?: "personal-assistant",
        audience = environment.config.propertyOrNull("jwt.audience")?.getString() ?: "personal-assistant-users",
        realm = environment.config.propertyOrNull("jwt.realm")?.getString() ?: "personal-assistant"
    )

    val database = DatabaseFactory.init()
    val userRepository = UserRepository()
    val authService = AuthService(userRepository, jwtConfig)
    authService.bootstrapAdminIfConfigured()

    dependencies {
        provide<Database> { database }
        provide<AiConfig> { aiConfig }
        provide<JwtConfig> { jwtConfig }
        provide<UserRepository> { userRepository }
        provide<AuthService> { authService }
        provide<IngredientRepository>(IngredientRepositoryImpl::class)
        provide<IngredientService>(IngredientServiceImpl::class)
        provide<MealService>(MealServiceImpl::class)
        provide<MealRepository>(MealRepositoryImpl::class)
        provide<ShoppingRepository>(ShoppingRepositoryImpl::class)
        provide<ShoppingService>(ShoppingServiceImpl::class)
        provide<GeminiService>(GeminiService::class)
        provide<GeminiConnector>(GeminiConnector::class)
        provide<CashFlowRepository>(CashFlowRepository::class)
        provide<BalanceRepository>(BalanceRepository::class)
        provide<CashFlowAiService> { CashFlowAiService(resolve()) }
        provide<CashFlowClassifier> { resolve<CashFlowAiService>() }
        provide<CashFlowService>(CashFlowServiceImpl::class)
        provide<BalanceService>(BalanceServiceImpl::class)
    }
}
