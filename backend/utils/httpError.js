// An error with an HTTP status that routes and the assistant can show as-is.
class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    if (details) this.details = details;
  }
}

module.exports = HttpError;
