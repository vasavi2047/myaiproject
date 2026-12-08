export function notFoundHandler(req, res) {
  res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "The requested API route was not found." } });
}
export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  const status = Number.isInteger(error.statusCode) ? error.statusCode : Number.isInteger(error.status) ? error.status : 500;
  const code = typeof error.code === "string" ? error.code : status === 500 ? "INTERNAL_SERVER_ERROR" : "REQUEST_ERROR";
  const message = status >= 500 && process.env.NODE_ENV === "production" ? "An unexpected error occurred." : error.message || "An unexpected error occurred.";
  if (status >= 500) console.error(error);
  return res.status(status).json({ success: false, error: { code, message } });
}