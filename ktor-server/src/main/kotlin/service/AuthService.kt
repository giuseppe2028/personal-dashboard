package service

import Exception.ForbiddenException
import Exception.TooManyRequestsException
import Exception.UnauthorizedException
import Exception.ValidationException
import config.JwtConfig
import dto.AuthResponseDto
import dto.AuthStatusDto
import dto.ChangePasswordRequestDto
import dto.LoginRequestDto
import dto.SetupRequestDto
import dto.UserDto
import dto.toDto
import org.jetbrains.exposed.v1.jdbc.transactions.transaction
import org.mindrot.jbcrypt.BCrypt
import org.slf4j.LoggerFactory
import repository.UserRepository
import java.security.MessageDigest
import java.util.concurrent.ConcurrentHashMap

class AuthService(
    private val userRepository: UserRepository,
    private val jwtConfig: JwtConfig,
    private val bcryptRounds: Int = DEFAULT_BCRYPT_ROUNDS,
    private val requiredSetupToken: String? = System.getenv("SETUP_TOKEN")?.trim()?.takeIf { it.isNotBlank() }
) {
    companion object {
        const val DEFAULT_BCRYPT_ROUNDS = 12
        const val MIN_PASSWORD_LENGTH = 10
        const val MAX_FAILED_ATTEMPTS = 5
        const val MAX_FAILED_ATTEMPTS_PER_ACCOUNT = 10
        const val WINDOW_MS = 15L * 60 * 1000 // 15 minuti
        private const val MAX_TRACKED_KEYS = 2_000
        private val USERNAME_REGEX = Regex("^[a-zA-Z0-9._-]{3,32}$")

        // Hash fittizio per eseguire comunque BCrypt.checkpw quando l'utente non esiste (mitiga timing enumeration)
        private val DUMMY_HASH = BCrypt.hashpw("dummy-password-timing-protection", BCrypt.gensalt(10))
    }

    private val logger = LoggerFactory.getLogger(AuthService::class.java)
    private val failedAttempts = ConcurrentHashMap<String, MutableList<Long>>()
    private val accountFailedAttempts = ConcurrentHashMap<String, MutableList<Long>>()

    fun getStatus(): AuthStatusDto {
        val count = userRepository.count()
        return AuthStatusDto(initialized = count > 0L)
    }

    /**
     * Se ADMIN_USERNAME e ADMIN_PASSWORD sono configurate come env var e il DB non ha ancora utenti,
     * crea automaticamente l'utente amministratore con password hashata in BCrypt.
     */
    fun bootstrapAdminIfConfigured() {
        val adminUser = System.getenv("ADMIN_USERNAME")?.trim()?.takeIf { it.isNotBlank() } ?: return
        val adminPass = System.getenv("ADMIN_PASSWORD")?.takeIf { it.isNotBlank() } ?: return
        val displayName = System.getenv("ADMIN_DISPLAY_NAME")?.trim()?.takeIf { it.isNotBlank() } ?: adminUser

        if (userRepository.count() > 0L) return

        if (adminPass.length < MIN_PASSWORD_LENGTH) {
            logger.warn("ADMIN_PASSWORD is shorter than {} characters; skipping bootstrap", MIN_PASSWORD_LENGTH)
            return
        }

        val hash = BCrypt.hashpw(adminPass, BCrypt.gensalt(bcryptRounds))
        val created = userRepository.createIfFirstUser(adminUser, hash, displayName)
        if (created != null) {
            logger.info("Bootstrapped initial admin user username={}", created.username)
        }
    }

    /**
     * Setup one-time del primo utente amministratore.
     * Funziona SOLO quando non esiste ancora nessun utente nel DB; poi si blocca per sempre (403).
     */
    fun setupFirstAdmin(request: SetupRequestDto): AuthResponseDto {
        // Se SETUP_TOKEN è configurato in produzione, blocca qualsiasi tentativo di setup non autorizzato
        if (requiredSetupToken != null) {
            val provided = request.setupToken?.trim() ?: ""
            val ok = MessageDigest.isEqual(
                requiredSetupToken.toByteArray(Charsets.UTF_8),
                provided.toByteArray(Charsets.UTF_8)
            )
            if (!ok) {
                throw ForbiddenException("Token di setup mancante o non valido")
            }
        }

        val normalizedUsername = request.username.trim().lowercase()
        validateUsername(normalizedUsername)
        validatePassword(request.password)

        val displayName = request.displayName.trim().ifBlank { request.username.trim() }.take(128)
        val hash = BCrypt.hashpw(request.password, BCrypt.gensalt(bcryptRounds))

        val created = userRepository.createIfFirstUser(normalizedUsername, hash, displayName)
            ?: throw ForbiddenException("Setup già completato: la registrazione pubblica è disabilitata")

        logger.info("Initial admin account created via setup username={}", normalizedUsername)
        val (userDto, tokenVersion) = transaction { created.toDto() to created.tokenVersion }
        val token = jwtConfig.generateToken(userDto.id, userDto.username, tokenVersion)
        return AuthResponseDto(token = token, user = userDto)
    }

    fun login(request: LoginRequestDto, clientKey: String): AuthResponseDto {
        val normalizedUsername = request.username.trim().lowercase()
        val rateKey = "$clientKey|$normalizedUsername"
        checkRateLimit(failedAttempts, rateKey, MAX_FAILED_ATTEMPTS)
        if (normalizedUsername.isNotBlank()) {
            // Limite anche sul solo username: resiste a brute-force distribuito o IP rotation
            checkRateLimit(accountFailedAttempts, normalizedUsername, MAX_FAILED_ATTEMPTS_PER_ACCOUNT)
        }

        if (normalizedUsername.isBlank() || request.password.isBlank()) {
            recordFailure(failedAttempts, rateKey)
            throw UnauthorizedException("Credenziali non valide")
        }

        val user = userRepository.findByUsername(normalizedUsername)
        if (user == null) {
            runCatching { BCrypt.checkpw(request.password, DUMMY_HASH) }
            recordFailure(failedAttempts, rateKey)
            recordFailure(accountFailedAttempts, normalizedUsername)
            logger.warn("Login failed: unknown username={} client={}", normalizedUsername, clientKey)
            throw UnauthorizedException("Credenziali non valide")
        }

        val valid = runCatching { BCrypt.checkpw(request.password, user.passwordHash) }.getOrDefault(false)
        if (!valid) {
            recordFailure(failedAttempts, rateKey)
            recordFailure(accountFailedAttempts, normalizedUsername)
            logger.warn("Login failed: invalid password username={} client={}", normalizedUsername, clientKey)
            throw UnauthorizedException("Credenziali non valide")
        }

        failedAttempts.remove(rateKey)
        accountFailedAttempts.remove(normalizedUsername)
        val (userDto, tokenVersion) = transaction { user.toDto() to user.tokenVersion }
        val token = jwtConfig.generateToken(userDto.id, userDto.username, tokenVersion)
        logger.info("Login succeeded username={}", userDto.username)
        return AuthResponseDto(token = token, user = userDto)
    }

    fun getCurrentUser(userId: Int): UserDto = transaction {
        val user = userRepository.findById(userId)
            ?: throw UnauthorizedException("Utente non valido")
        user.toDto()
    }

    /**
     * Revoca istantaneamente tutti i JWT emessi finora per questo utente.
     */
    fun logoutAll(userId: Int) {
        userRepository.incrementTokenVersion(userId)
            ?: throw UnauthorizedException("Utente non valido")
        logger.info("Revoked all active sessions for userId={}", userId)
    }

    /**
     * Cambia password, revoca tutti i vecchi token e rilascia un nuovo JWT per la sessione corrente.
     */
    fun changePassword(userId: Int, request: ChangePasswordRequestDto): AuthResponseDto {
        validatePassword(request.newPassword)
        if (request.newPassword == request.currentPassword) {
            throw ValidationException("La nuova password deve essere diversa da quella attuale")
        }

        val user = userRepository.findById(userId)
            ?: throw UnauthorizedException("Utente non valido")

        val matches = runCatching {
            BCrypt.checkpw(request.currentPassword, user.passwordHash)
        }.getOrDefault(false)

        if (!matches) {
            throw UnauthorizedException("La password attuale non è corretta")
        }

        val newHash = BCrypt.hashpw(request.newPassword, BCrypt.gensalt(bcryptRounds))
        val updated = userRepository.updatePasswordAndRevokeTokens(userId, newHash)
            ?: throw UnauthorizedException("Utente non valido")

        val (userDto, newVersion) = transaction { updated.toDto() to updated.tokenVersion }
        val freshToken = jwtConfig.generateToken(userDto.id, userDto.username, newVersion)
        logger.info("Password changed and previous sessions revoked for userId={}", userId)
        return AuthResponseDto(token = freshToken, user = userDto)
    }

    private fun validateUsername(username: String) {
        if (!USERNAME_REGEX.matches(username)) {
            throw ValidationException("Lo username deve avere 3-32 caratteri (lettere, numeri, '.', '_' o '-')")
        }
    }

    private fun validatePassword(password: String) {
        if (password.length < MIN_PASSWORD_LENGTH) {
            throw ValidationException("La password deve avere almeno $MIN_PASSWORD_LENGTH caratteri")
        }
        if (password.length > 128) {
            throw ValidationException("La password non può superare 128 caratteri")
        }
        val hasLetter = password.any { it.isLetter() }
        val hasDigit = password.any { it.isDigit() }
        if (!hasLetter || !hasDigit) {
            throw ValidationException("La password deve contenere almeno una lettera e un numero")
        }
    }

    private fun checkRateLimit(map: ConcurrentHashMap<String, MutableList<Long>>, key: String, maxAllowed: Int) {
        val now = System.currentTimeMillis()
        val list = map[key] ?: return
        synchronized(list) {
            list.removeIf { now - it > WINDOW_MS }
            if (list.size >= maxAllowed) {
                throw TooManyRequestsException("Troppi tentativi falliti. Riprova tra 15 minuti.")
            }
        }
    }

    private fun recordFailure(map: ConcurrentHashMap<String, MutableList<Long>>, key: String) {
        val now = System.currentTimeMillis()
        if (map.size > MAX_TRACKED_KEYS) {
            map.clear()
        }
        val list = map.computeIfAbsent(key) { mutableListOf() }
        synchronized(list) {
            list.removeIf { now - it > WINDOW_MS }
            list.add(now)
        }
    }
}
