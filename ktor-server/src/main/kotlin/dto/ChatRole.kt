package dto

import kotlinx.serialization.Serializable

@Serializable
enum class ChatRole {
    @kotlinx.serialization.SerialName("system")
    SYSTEM,

    @kotlinx.serialization.SerialName("user")
    USER,

    @kotlinx.serialization.SerialName("assistant")
    ASSISTANT
}

