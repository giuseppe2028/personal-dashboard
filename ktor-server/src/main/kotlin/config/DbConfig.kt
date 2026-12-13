package config

import com.zaxxer.hikari.HikariConfig
import com.zaxxer.hikari.HikariDataSource
import data.BalanceTable
import data.CashFlowTable
import data.IngredientTable
import data.MealIngredientTable
import data.MealTable
import data.ShoppingIngredientTable
import data.ShoppingTable
import data.UserTable
import org.jetbrains.exposed.v1.jdbc.Database
import org.jetbrains.exposed.v1.jdbc.SchemaUtils
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.slf4j.LoggerFactory
import java.io.File
import java.net.URI
import java.net.URLDecoder
import java.nio.charset.StandardCharsets

data class ParsedPostgresUrl(
    val jdbcUrl: String,
    val username: String?,
    val password: String?
)

object DatabaseFactory {

    private val logger = LoggerFactory.getLogger(DatabaseFactory::class.java)

    fun init(): Database {
        val databaseUrl = System.getenv("DATABASE_URL")?.trim()?.takeIf { it.isNotBlank() }

        val database = if (databaseUrl != null) {
            connectPostgres(databaseUrl)
        } else {
            connectSqlite()
        }

        transaction(database) {
            SchemaUtils.create(IngredientTable)
            SchemaUtils.create(MealTable)
            SchemaUtils.create(MealIngredientTable)
            SchemaUtils.create(ShoppingTable)
            SchemaUtils.create(ShoppingIngredientTable)
            SchemaUtils.create(CashFlowTable)
            SchemaUtils.create(BalanceTable)
            SchemaUtils.create(UserTable)

            // Migrazione sicura per DB preesistenti creati prima dell'aggiunta di token_version
            runCatching {
                exec("ALTER TABLE users ADD COLUMN token_version INT NOT NULL DEFAULT 1")
            }
        }

        return database
    }

    private fun connectPostgres(rawUrl: String): Database {
        val parsed = parsePostgresUrl(rawUrl)
        logger.info("Connecting to PostgreSQL database via HikariCP")

        val config = HikariConfig().apply {
            jdbcUrl = parsed.jdbcUrl
            driverClassName = "org.postgresql.Driver"
            parsed.username?.let { username = it }
            parsed.password?.let { password = it }
            // Tuned for Neon serverless (scale-to-zero) + Render Free 512MB RAM
            maximumPoolSize = 5
            minimumIdle = 0
            idleTimeout = 60_000
            maxLifetime = 300_000
            connectionTimeout = 20_000
            keepaliveTime = 0
        }

        val dataSource = HikariDataSource(config)
        return Database.connect(dataSource)
    }

    private fun connectSqlite(): Database {
        val envPath = System.getenv("SQLITE_DB_PATH")?.takeIf { it.isNotBlank() }
        val dbPath = envPath ?: when {
            File("ktor-server/data/db.db").exists() -> "ktor-server/data/db.db"
            else -> "data/db.db"
        }

        val dbFile = File(dbPath).absoluteFile
        dbFile.parentFile?.mkdirs()
        logger.info("Connecting to SQLite database at {}", dbFile.path)

        return Database.connect(
            url = "jdbc:sqlite:${dbFile.path}",
            driver = "org.sqlite.JDBC"
        )
    }

    /**
     * Converte URL PostgreSQL standard (es. formato Neon `postgresql://user:pass@host/db?sslmode=require`
     * o `postgres://...`) in formato JDBC (`jdbc:postgresql://host:port/db?...`) + credenziali separate.
     */
    internal fun parsePostgresUrl(
        rawUrl: String,
        fallbackUser: String? = System.getenv("DATABASE_USER"),
        fallbackPassword: String? = System.getenv("DATABASE_PASSWORD")
    ): ParsedPostgresUrl {
        val trimmed = rawUrl.trim()
        if (trimmed.startsWith("jdbc:postgresql://", ignoreCase = true)) {
            return ParsedPostgresUrl(
                jdbcUrl = trimmed,
                username = fallbackUser?.takeIf { it.isNotBlank() },
                password = fallbackPassword?.takeIf { it.isNotBlank() }
            )
        }

        val normalized = when {
            trimmed.startsWith("postgres://", ignoreCase = true) ->
                "postgresql://" + trimmed.substring("postgres://".length)
            trimmed.startsWith("postgresql://", ignoreCase = true) -> trimmed
            else -> throw IllegalArgumentException("Unsupported DATABASE_URL scheme (expected postgres:// or postgresql://)")
        }

        val uri = URI(normalized)
        val host = uri.host ?: throw IllegalArgumentException("Missing host in DATABASE_URL")
        val port = if (uri.port != -1) ":${uri.port}" else ""
        val path = uri.rawPath.orEmpty().ifBlank { "/neondb" }

        val userInfo = uri.rawUserInfo
        var user: String? = fallbackUser?.takeIf { it.isNotBlank() }
        var pass: String? = fallbackPassword?.takeIf { it.isNotBlank() }

        if (!userInfo.isNullOrBlank()) {
            val parts = userInfo.split(":", limit = 2)
            user = URLDecoder.decode(parts[0], StandardCharsets.UTF_8)
            if (parts.size > 1) {
                pass = URLDecoder.decode(parts[1], StandardCharsets.UTF_8)
            }
        }

        val queryParams = uri.rawQuery
            ?.split("&")
            ?.filter { it.isNotBlank() }
            ?.map { param ->
                // pgJDBC usa camelCase `channelBinding` anziché `channel_binding` (libpq/Neon)
                if (param.startsWith("channel_binding=", ignoreCase = true)) {
                    "channelBinding=" + param.substringAfter("=")
                } else {
                    param
                }
            }
            ?.toMutableList()
            ?: mutableListOf()

        // Su host remoti (es. Neon) garantisce sslmode=require se non specificato
        val isLocalHost = host == "localhost" || host == "127.0.0.1"
        if (!isLocalHost && queryParams.none { it.startsWith("sslmode=", ignoreCase = true) }) {
            queryParams.add("sslmode=require")
        }

        val querySuffix = if (queryParams.isNotEmpty()) "?${queryParams.joinToString("&")}" else ""
        val jdbcUrl = "jdbc:postgresql://$host$port$path$querySuffix"

        return ParsedPostgresUrl(
            jdbcUrl = jdbcUrl,
            username = user,
            password = pass
        )
    }
}
