const NOTFOUND = "No elements found"

export class NotFoundError extends Error {
    constructor(message) {
        super(message);
        this.name = "NotFoundError";
        this.customMessage = message || NOTFOUND
        this.customCode = 404
    }

}