import { Router } from 'express';
import { db } from '../db';
import { AuthedRequest, requireAuth } from '../middleware/auth';
import { audit } from '../middleware/audit';
import { v4 as uuid } from 'uuid';

const router = Router();

router.get('/', requireAuth, async (req: AuthedRequest, res) => {
  try {
    const { userId } = req.query;
    if (userId) {
      const rows = await db.all('SELECT * FROM download_logs WHERE "userId" = $1 ORDER BY "downloadedAt" DESC', [String(userId)]);
      return res.json(rows);
    }
    const all = await db.all('SELECT * FROM download_logs ORDER BY "downloadedAt" DESC');
    res.json(all);
  } catch (err) {
    console.error('Get logs error:', err);
    res.status(500).json({ message: '获取下载日志失败' });
  }
});

router.post(
  '/',
  requireAuth,
  audit('download:log', (req) => `toolId=${req.body?.toolId};version=${req.body?.version}`),
  async (req: AuthedRequest, res) => {
    try {
      const { toolId, toolName, version, type } = req.body;
      if (!toolId || !toolName || !version || !type) return res.status(400).json({ message: '缺少必填字段' });
      const id = uuid();
      const downloadedAt = new Date().toISOString();
      await db.run(
        `INSERT INTO download_logs (id, "userId", username, "toolId", "toolName", version, type, "downloadedAt")
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [id, req.user!.id, req.user!.username, toolId, toolName, version, type, downloadedAt]
      );
      res.status(201).json({ id, userId: req.user!.id, username: req.user!.username, toolId, toolName, version, type, downloadedAt });
    } catch (err) {
      console.error('Create log error:', err);
      res.status(500).json({ message: '记录下载日志失败' });
    }
  }
);

export default router;
