package entity

import data.UserTable
import org.jetbrains.exposed.v1.core.dao.id.EntityID
import org.jetbrains.exposed.v1.dao.IntEntity
import org.jetbrains.exposed.v1.dao.IntEntityClass

class UserEntity(id: EntityID<Int>) : IntEntity(id) {
    companion object : IntEntityClass<UserEntity>(UserTable)

    var username by UserTable.username
    var passwordHash by UserTable.passwordHash
    var displayName by UserTable.displayName
    var tokenVersion by UserTable.tokenVersion
    var createdAt by UserTable.createdAt
}
