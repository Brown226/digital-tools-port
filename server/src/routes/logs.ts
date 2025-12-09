import { Router } from 'express';
import { db } from '../db';
import { AuthedRequest, requireAuth } from '../middleware/auth';
import { audit } from '../middleware/audit';
import { v4 as uuid } from 'uuid';

const router = Router();

router.get('/', requireAuth, (req: AuthedRequest, res) => {
  const { userId } = req.query;
  if (userId) {
    const rows = db
      .prepare('SELECT * FROM download_logs WHERE userId = ? ORDER BY downloadedAt DESC')
      .all(String(userId));
    return res.json(rows);
  }
  const all = db.prepare('SELECT * FROM download_logs ORDER BY downloadedAt DESC').all();
  res.json(all);
});

router.post(
  '/',
  requireAuth,
  audit('download:log', (req) => `toolId=${req.body?.toolId};version=${req.body?.version}`),
  (req: AuthedRequest, res) => {
    const { toolId, toolName, version, type } = req.body;
    if (!toolId || !toolName || !version || !type) return res.status(400).json({ message: '缺少必填字段' });
    const id = uuid();
    const downloadedAt = new Date().toISOString();
    db.prepare(
      `INSERT INTO download_logs (id, userId, username, toolId, toolName, version, type, downloadedAt)
       VALUES (@id,@userId,@username,@toolId,@toolName,@version,@type,@downloadedAt)`
    ).run({
      id,
      userId: req.user!.id,
      username: req.user!.username,
      toolId,
      toolName,
      version,
      type,
      downloadedAt,
    });
    res.status(201).json({ id, userId: req.user!.id, username: req.user!.username, toolId, toolName, version, type, downloadedAt });
  }
);

export default router;

