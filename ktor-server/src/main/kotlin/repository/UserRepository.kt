package repository

import data.UserTable
import entity.UserEntity
import org.jetbrains.exposed.v1.core.eq
import org.jetbrains.exposed.v1.jdbc.selectAll
import org.jetbrains.exposed.v1.jdbc.transactions.transaction

class UserRepository {

    fun count(): Long = transaction {
        UserTable.selectAll().count()
    }

    fun findByUsername(username: String): UserEntity? = transaction {
        val normalized = username.trim().lowercase()
        UserEntity.find { UserTable.username eq normalized }.firstOrNull()
    }

    fun findById(id: Int): UserEntity? = transaction {
        UserEntity.findById(id)
    }

    fun create(username: String, passwordHash: String, displayName: String): UserEntity = transaction {
        UserEntity.new {
            this.username = username.trim().lowercase()
            this.passwordHash = passwordHash
            this.displayName = displayName.trim()
            this.createdAt = System.currentTimeMillis()
        }
    }

    /**
     * Crea il primo utente in modo atomico solo se la tabella è vuota.
     * Ritorna null se esiste già almeno un utente.
     */
    fun createIfFirstUser(username: String, passwordHash: String, displayName: String): UserEntity? = transaction {
        if (UserTable.selectAll().count() > 0L) {
            return@transaction null
        }
        UserEntity.new {
            this.username = username.trim().lowercase()
            this.passwordHash = passwordHash
            this.displayName = displayName.trim()
            this.createdAt = System.currentTimeMillis()
        }
    }

    fun updatePasswordHash(id: Int, newPasswordHash: String): Boolean = transaction {
        val user = UserEntity.findById(id) ?: return@transaction false
        user.passwordHash = newPasswordHash
        true
    }
}
