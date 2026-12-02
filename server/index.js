import 'dotenv/config';
import express from 'express';
import cors from 'cors';

import categoriesRouter from './routes/categories.js';
import videosRouter from './routes/videos.js';
import searchRouter from './routes/search.js';
import streamRouter from './routes/stream.js';
import captionsRouter from './routes/captions.js';

import { apiLimiter, streamLimiter } from './middleware/rateLimit.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { cacheStats } from './services/cache.js';

const requiredEnvVars = ['GOOGLE_API_KEY', 'ROOT_FOLDER_ID'];
const missing = requiredEnvVars.filter(v => !process.env[v]);
if (missing.length > 0) {
  console.error(`Missing required environment variables: ${missing.join(', ')}`);
  console.error('Copy .env.example to .env and fill in the values.');
  process.exit(1);
}

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  credentials: false,
}));

app.use(express.json());

// Apply rate limiting to all API routes
app.use('/api', apiLimiter);

// Health check (before rate limit considerations matter much, but still under /api)
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    uptime: process.uptime(),
    cache: cacheStats(),
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/categories', categoriesRouter);
app.use('/api/videos', videosRouter);
app.use('/api/search', searchRouter);
app.use('/api/captions', captionsRouter);
app.use('/api/stream', streamLimiter, streamRouter);

app.use(notFound);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`drivecine server running on http://localhost:${PORT}`);
  console.log(`Root folder: ${process.env.ROOT_FOLDER_ID}`);
});
