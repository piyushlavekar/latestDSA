export const notFound = (req, res, _next) =>
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });

export const errorHandler = (err, _req, res, _next) => {
  const status = err.status || 500;
  if (process.env.NODE_ENV !== 'production') console.error(err);
  res.status(status).json({
    message: err.message || 'Internal server error',
    ...(err.details ? { details: err.details } : {}),
  });
};
