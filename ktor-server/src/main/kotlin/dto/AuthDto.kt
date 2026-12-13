package dto

import entity.UserEntity
import kotlinx.serialization.Serializable

@Serializable
data class UserDto(
    val id: Int,
    val username: String,
    val displayName: String
)

@Serializable
data class AuthStatusDto(
    val initialized: Boolean
)

@Serializable
data class SetupRequestDto(
    val username: String,
    val password: String,
    val displayName: String = "",
    val setupToken: String? = null
)

@Serializable
data class LoginRequestDto(
    val username: String,
    val password: String
)

@Serializable
data class AuthResponseDto(
    val token: String,
    val user: UserDto
)

@Serializable
data class ChangePasswordRequestDto(
    val currentPassword: String,
    val newPassword: String
)

fun UserEntity.toDto() = UserDto(
    id = this.id.value,
    username = this.username,
    displayName = this.displayName
)
