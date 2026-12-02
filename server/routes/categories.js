import { Router } from 'express';
import { listFiles } from '../services/driveClient.js';
import { cacheGet, cacheSet } from '../services/cache.js';

const router = Router();
const MIME_FOLDER = 'application/vnd.google-apps.folder';
const IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp'];
const VIDEO_MIMES = ['video/mp4', 'video/x-matroska', 'video/quicktime', 'video/webm'];

async function getFolderThumbnail(folderId) {
  try {
    const result = await listFiles({
      q: `'${folderId}' in parents and (name = 'thumbnail.jpg' or name = 'thumbnail.png' or name = 'cover.jpg' or name = 'cover.png') and trashed = false`,
      fields: 'files(id, name, thumbnailLink, webContentLink)',
      pageSize: 1,
      key: process.env.GOOGLE_API_KEY,
    });
    if (result.files && result.files.length > 0) {
      const f = result.files[0];
      return f.thumbnailLink?.replace('=s220', '=s800') || null;
    }
  } catch (_) {}
  return null;
}

async function getVideoCount(folderId) {
  try {
    const mimeQuery = VIDEO_MIMES.map(m => `mimeType = '${m}'`).join(' or ');
    const result = await listFiles({
      q: `'${folderId}' in parents and (${mimeQuery}) and trashed = false`,
      fields: 'files(id)',
      pageSize: 1000,
      key: process.env.GOOGLE_API_KEY,
    });
    return result.files?.length || 0;
  } catch (_) {
    return 0;
  }
}

router.get('/', async (req, res, next) => {
  try {
    const cacheKey = `categories:${process.env.ROOT_FOLDER_ID}`;
    const cached = cacheGet(cacheKey);
    if (cached) {
      res.set('X-Cache', 'HIT');
      res.set('Cache-Control', `public, max-age=${process.env.CACHE_TTL_CATEGORIES || 60}`);
      return res.json(cached);
    }

    const result = await listFiles({
      q: `'${process.env.ROOT_FOLDER_ID}' in parents and mimeType = '${MIME_FOLDER}' and trashed = false`,
      fields: 'files(id, name, createdTime, modifiedTime)',
      orderBy: 'name',
      pageSize: 100,
      key: process.env.GOOGLE_API_KEY,
    });

    const folders = result.files || [];

    const categories = await Promise.all(
      folders.map(async (folder) => {
        const [thumbnailUrl, videoCount] = await Promise.all([
          getFolderThumbnail(folder.id),
          getVideoCount(folder.id),
        ]);
        return {
          id: folder.id,
          name: folder.name,
          thumbnailUrl,
          videoCount,
          createdAt: folder.createdTime,
          modifiedAt: folder.modifiedTime,
        };
      })
    );

    const ttl = parseInt(process.env.CACHE_TTL_CATEGORIES || '60');
    cacheSet(cacheKey, categories, ttl);

    res.set('Cache-Control', `public, max-age=${ttl}`);
    res.json(categories);
  } catch (err) {
    next(err);
  }
});

export default router;
