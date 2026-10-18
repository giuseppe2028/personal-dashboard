
package Exception

class ExternalServiceError(message: String) :
    RuntimeException("External service error: $message")
