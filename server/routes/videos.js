import { Router } from 'express';
import { listFiles, getFile } from '../services/driveClient.js';
import { cacheGet, cacheSet } from '../services/cache.js';

const router = Router();

const VIDEO_MIMES = ['video/mp4', 'video/x-matroska', 'video/quicktime', 'video/webm'];
const CAPTION_EXTS = ['.vtt', '.srt'];

function isVideo(file) {
  return VIDEO_MIMES.includes(file.mimeType);
}

function isCaption(file) {
  return CAPTION_EXTS.some(ext => file.name.toLowerCase().endsWith(ext));
}

function getBaseName(filename) {
  return filename.replace(/\.[^.]+$/, '').replace(/\.[a-z]{2}$/, '');
}

function buildVideoObject(file, captionFiles) {
  const baseName = getBaseName(file.name);
  const relatedCaptions = captionFiles.filter(c => {
    const captionBase = getBaseName(c.name);
    return captionBase === baseName || captionBase.startsWith(baseName + '.');
  });

  const captions = relatedCaptions.map(c => {
    const parts = c.name.replace(/\.[^.]+$/, '').split('.');
    const lang = parts.length > 1 ? parts[parts.length - 1] : 'en';
    return { id: c.id, lang, name: c.name };
  });

  return {
    id: file.id,
    name: file.name,
    title: file.name.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' '),
    description: file.description || '',
    thumbnailUrl: file.thumbnailLink?.replace('=s220', '=s800') || null,
    duration: file.videoMediaMetadata?.durationMillis
      ? Math.floor(parseInt(file.videoMediaMetadata.durationMillis) / 1000)
      : null,
    width: file.videoMediaMetadata?.width || null,
    height: file.videoMediaMetadata?.height || null,
    mimeType: file.mimeType,
    size: file.size ? parseInt(file.size) : null,
    createdAt: file.createdTime,
    modifiedAt: file.modifiedTime,
    hasCaptions: captions.length > 0,
    captions,
  };
}

// GET /api/videos?folderId=<id>&page=<n>&limit=<n>&sort=<field>&pageToken=<token>
router.get('/', async (req, res, next) => {
  try {
    const { folderId, limit = '24', pageToken, sort = 'createdTime desc' } = req.query;

    if (!folderId) {
      return res.status(400).json({ error: 'folderId is required' });
    }

    const cacheKey = `videos:${folderId}:${limit}:${pageToken || 'first'}:${sort}`;
    const cached = cacheGet(cacheKey);
    if (cached) {
      res.set('X-Cache', 'HIT');
      return res.json(cached);
    }

    const mimeQuery = VIDEO_MIMES.map(m => `mimeType = '${m}'`).join(' or ');
    const captionQuery = `(name contains '.vtt' or name contains '.srt')`;

    const [videosResult, captionsResult] = await Promise.all([
      listFiles({
        q: `'${folderId}' in parents and (${mimeQuery}) and trashed = false`,
        fields: 'nextPageToken, files(id, name, description, mimeType, size, thumbnailLink, videoMediaMetadata, createdTime, modifiedTime)',
        pageSize: parseInt(limit),
        orderBy: sort,
        pageToken: pageToken || undefined,
        key: process.env.GOOGLE_API_KEY,
      }),
      listFiles({
        q: `'${folderId}' in parents and ${captionQuery} and trashed = false`,
        fields: 'files(id, name)',
        pageSize: 1000,
        key: process.env.GOOGLE_API_KEY,
      }),
    ]);

    const captionFiles = captionsResult.files || [];
    const videos = (videosResult.files || []).map(f => buildVideoObject(f, captionFiles));

    const response = {
      videos,
      nextPageToken: videosResult.nextPageToken || null,
      total: videos.length,
    };

    const ttl = parseInt(process.env.CACHE_TTL_VIDEOS || '30');
    cacheSet(cacheKey, response, ttl);

    res.set('Cache-Control', `public, max-age=${ttl}`);
    res.json(response);
  } catch (err) {
    next(err);
  }
});

// GET /api/videos/recent — latest videos across ALL folders
router.get('/recent', async (req, res, next) => {
  try {
    const { limit = '12' } = req.query;
    const cacheKey = `videos:recent:${limit}`;
    const cached = cacheGet(cacheKey);
    if (cached) {
      res.set('X-Cache', 'HIT');
      return res.json(cached);
    }

    const mimeQuery = VIDEO_MIMES.map(m => `mimeType = '${m}'`).join(' or ');

    // Find all subfolders first
    const foldersResult = await listFiles({
      q: `'${process.env.ROOT_FOLDER_ID}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
      fields: 'files(id)',
      pageSize: 100,
      key: process.env.GOOGLE_API_KEY,
    });

    const folderIds = (foldersResult.files || []).map(f => f.id);
    if (folderIds.length === 0) return res.json([]);

    const parentQuery = folderIds.map(id => `'${id}' in parents`).join(' or ');

    const videosResult = await listFiles({
      q: `(${parentQuery}) and (${mimeQuery}) and trashed = false`,
      fields: 'files(id, name, description, mimeType, size, thumbnailLink, videoMediaMetadata, createdTime, modifiedTime, parents)',
      pageSize: parseInt(limit),
      orderBy: 'createdTime desc',
      key: process.env.GOOGLE_API_KEY,
    });

    const videos = (videosResult.files || []).map(f => buildVideoObject(f, []));

    cacheSet(cacheKey, videos, 30);
    res.set('Cache-Control', 'public, max-age=30');
    res.json(videos);
  } catch (err) {
    next(err);
  }
});

// GET /api/videos/:fileId — single video metadata
router.get('/:fileId', async (req, res, next) => {
  try {
    const { fileId } = req.params;
    const cacheKey = `video:${fileId}`;
    const cached = cacheGet(cacheKey);
    if (cached) {
      res.set('X-Cache', 'HIT');
      return res.json(cached);
    }

    const file = await getFile(
      fileId,
      'id, name, description, mimeType, size, thumbnailLink, videoMediaMetadata, createdTime, modifiedTime, parents'
    );

    // Get captions in same folder
    const parentId = file.parents?.[0];
    let captionFiles = [];
    if (parentId) {
      const captionsResult = await listFiles({
        q: `'${parentId}' in parents and (name contains '.vtt' or name contains '.srt') and trashed = false`,
        fields: 'files(id, name)',
        pageSize: 100,
        key: process.env.GOOGLE_API_KEY,
      });
      captionFiles = captionsResult.files || [];
    }

    const video = buildVideoObject(file, captionFiles);
    video.folderId = parentId;

    cacheSet(cacheKey, video, 300);
    res.json(video);
  } catch (err) {
    next(err);
  }
});

export default router;
