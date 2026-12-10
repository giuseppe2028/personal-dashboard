package Exception

class UnauthorizedException(message: String = "Unauthorized") : RuntimeException(message)

class ForbiddenException(message: String = "Forbidden") : RuntimeException(message)

class TooManyRequestsException(message: String = "Too many requests, try again later") : RuntimeException(message)
