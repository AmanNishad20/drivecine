export function errorHandler(err, req, res, next) {
  console.error(`[ERROR] ${req.method} ${req.path}:`, err.message);

  // Google API errors
  if (err.code === 403) {
    return res.status(403).json({
      error: 'Access denied. Make sure the file is publicly shared.',
    });
  }

  if (err.code === 404 || err.status === 404) {
    return res.status(404).json({
      error: 'Resource not found.',
    });
  }

  if (err.code === 429) {
    return res.status(429).json({
      error: 'Google Drive API quota exceeded. Please try again later.',
    });
  }

  res.status(500).json({
    error: 'Internal server error.',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
}

export function notFound(req, res) {
  res.status(404).json({ error: `Route ${req.path} not found` });
}
