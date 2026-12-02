import { Router } from 'express';
import { google } from 'googleapis';
import { getFile } from '../services/driveClient.js';
import { cacheGet, cacheSet } from '../services/cache.js';

const router = Router();

// GET /api/stream/:fileId — proxies video with Range support
router.get('/:fileId', async (req, res, next) => {
  try {
    const { fileId } = req.params;
    const range = req.headers.range;

    // Get file size + mimeType (cached, since it rarely changes)
    const metaCacheKey = `streammeta:${fileId}`;
    let meta = cacheGet(metaCacheKey);
    if (!meta) {
      const file = await getFile(fileId, 'id, size, mimeType, name');
      meta = { size: parseInt(file.size), mimeType: file.mimeType, name: file.name };
      cacheSet(metaCacheKey, meta, 600);
    }

    const fileSize = meta.size;
    const drive = google.drive({ version: 'v3', auth: process.env.GOOGLE_API_KEY });

    if (range) {
      // Parse Range header: "bytes=start-end"
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : Math.min(start + 5 * 1024 * 1024, fileSize - 1); // 5MB chunks if no end given
      const chunkSize = end - start + 1;

      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunkSize,
        'Content-Type': meta.mimeType,
        'Cache-Control': 'public, max-age=3600',
      });

      const driveResponse = await drive.files.get(
        { fileId, alt: 'media' },
        {
          responseType: 'stream',
          headers: { Range: `bytes=${start}-${end}` },
        }
      );

      driveResponse.data.on('error', (err) => {
        if (!res.headersSent) next(err);
        else res.end();
      });

      driveResponse.data.pipe(res);
    } else {
      // No range requested — stream whole file
      res.writeHead(200, {
        'Content-Length': fileSize,
        'Content-Type': meta.mimeType,
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'public, max-age=3600',
      });

      const driveResponse = await drive.files.get(
        { fileId, alt: 'media' },
        { responseType: 'stream' }
      );

      driveResponse.data.on('error', (err) => {
        if (!res.headersSent) next(err);
        else res.end();
      });

      driveResponse.data.pipe(res);
    }
  } catch (err) {
    next(err);
  }
});

export default router;
