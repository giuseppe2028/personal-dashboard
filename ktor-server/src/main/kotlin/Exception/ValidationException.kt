
package Exception

class ValidationException(message: String) :
    RuntimeException("Validation error in: $message")
