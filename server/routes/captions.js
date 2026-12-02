import { Router } from 'express';
import { downloadFile, getFile } from '../services/driveClient.js';
import { srtToVtt, isSrt } from '../services/srtToVtt.js';
import { cacheGet, cacheSet } from '../services/cache.js';

const router = Router();

function streamToString(stream) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    stream.on('data', (chunk) => chunks.push(chunk));
    stream.on('end', () => resolve(Buffer.concat(chunks).toString('utf-8')));
    stream.on('error', reject);
  });
}

// GET /api/captions/:fileId — serves caption file as text/vtt
router.get('/:fileId', async (req, res, next) => {
  try {
    const { fileId } = req.params;
    const cacheKey = `caption:${fileId}`;
    const cached = cacheGet(cacheKey);
    if (cached) {
      res.set('Content-Type', 'text/vtt; charset=utf-8');
      res.set('X-Cache', 'HIT');
      return res.send(cached);
    }

    const meta = await getFile(fileId, 'id, name');
    const response = await downloadFile(fileId);
    const content = await streamToString(response.data);

    let vttContent = content;
    if (meta.name.toLowerCase().endsWith('.srt') || isSrt(content)) {
      vttContent = srtToVtt(content);
    } else if (!content.trim().startsWith('WEBVTT')) {
      vttContent = 'WEBVTT\n\n' + content;
    }

    cacheSet(cacheKey, vttContent, 600);

    res.set('Content-Type', 'text/vtt; charset=utf-8');
    res.set('Cache-Control', 'public, max-age=600');
    res.send(vttContent);
  } catch (err) {
    next(err);
  }
});

export default router;
