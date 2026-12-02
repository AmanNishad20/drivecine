import { Router } from 'express';
import { listFiles, downloadFile } from '../services/driveClient.js';
import { cacheGet, cacheSet } from '../services/cache.js';

const router = Router();
const VIDEO_MIMES = ['video/mp4', 'video/x-matroska', 'video/quicktime', 'video/webm'];
const MIME_FOLDER = 'application/vnd.google-apps.folder';

function streamToString(stream) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    stream.on('data', (chunk) => chunks.push(chunk));
    stream.on('end', () => resolve(Buffer.concat(chunks).toString('utf-8')));
    stream.on('error', reject);
  });
}

function buildVideoResult(file, categoryName, matchType) {
  return {
    id: file.id,
    name: file.name,
    title: file.name.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' '),
    description: file.description || '',
    thumbnailUrl: file.thumbnailLink?.replace('=s220', '=s800') || null,
    duration: file.videoMediaMetadata?.durationMillis
      ? Math.floor(parseInt(file.videoMediaMetadata.durationMillis) / 1000)
      : null,
    createdAt: file.createdTime,
    categoryName,
    categoryId: file.parents?.[0] || null,
    matchType, // 'title' | 'description' | 'captions'
  };
}

// GET /api/search?q=<query>&page=<n>
router.get('/', async (req, res, next) => {
  try {
    const { q, limit = '30' } = req.query;

    if (!q || q.trim().length === 0) {
      return res.json({ results: [], total: 0, query: '' });
    }

    const query = q.trim();
    const cacheKey = `search:${query.toLowerCase()}:${limit}`;
    const cached = cacheGet(cacheKey);
    if (cached) {
      res.set('X-Cache', 'HIT');
      return res.json(cached);
    }

    // Get folder map (id -> name) for category labeling
    const foldersResult = await listFiles({
      q: `'${process.env.ROOT_FOLDER_ID}' in parents and mimeType = '${MIME_FOLDER}' and trashed = false`,
      fields: 'files(id, name)',
      pageSize: 100,
      key: process.env.GOOGLE_API_KEY,
    });
    const folderMap = {};
    (foldersResult.files || []).forEach(f => { folderMap[f.id] = f.name; });

    const escapedQuery = query.replace(/'/g, "\\'");
    const mimeQuery = VIDEO_MIMES.map(m => `mimeType = '${m}'`).join(' or ');

    // Search by name and description (fullText covers both)
    const searchResult = await listFiles({
      q: `(${mimeQuery}) and fullText contains '${escapedQuery}' and trashed = false`,
      fields: 'files(id, name, description, mimeType, thumbnailLink, videoMediaMetadata, createdTime, parents)',
      pageSize: parseInt(limit),
      key: process.env.GOOGLE_API_KEY,
    });

    const results = (searchResult.files || []).map(file => {
      const categoryId = file.parents?.[0];
      const categoryName = folderMap[categoryId] || 'Unknown';
      const titleMatch = file.name.toLowerCase().includes(query.toLowerCase());
      const matchType = titleMatch ? 'title' : 'description';
      return buildVideoResult(file, categoryName, matchType);
    });

    const response = {
      results,
      total: results.length,
      query,
    };

    const ttl = parseInt(process.env.CACHE_TTL_SEARCH || '30');
    cacheSet(cacheKey, response, ttl);

    res.set('Cache-Control', `public, max-age=${ttl}`);
    res.json(response);
  } catch (err) {
    next(err);
  }
});

export default router;
