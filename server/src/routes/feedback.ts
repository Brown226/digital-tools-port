import { Router } from 'express';
import { db } from '../db';
import { AuthedRequest, requireAuth } from '../middleware/auth';
import { audit } from '../middleware/audit';
import { v4 as uuid } from 'uuid';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const { toolId } = req.query;
    if (toolId) {
      const rows = await db.all('SELECT * FROM feedback WHERE "toolId" = $1 ORDER BY "createdAt" DESC', [String(toolId)]);
      return res.json(rows);
    }
    const all = await db.all('SELECT * FROM feedback ORDER BY "createdAt" DESC');
    res.json(all);
  } catch (err) {
    console.error('Get feedback error:', err);
    res.status(500).json({ message: '获取反馈失败' });
  }
});

router.post(
  '/',
  requireAuth,
  audit('feedback:create', (req) => `toolId=${req.body?.toolId}`),
  async (req: AuthedRequest, res) => {
    try {
      const { toolId, rating, content } = req.body;
      if (!toolId || !rating || !content) return res.status(400).json({ message: '缺少必填字段' });
      const tool = await db.get('SELECT name FROM tools WHERE id = $1', [toolId]);
      if (!tool) return res.status(404).json({ message: '工具不存在' });
      const id = uuid();
      const createdAt = new Date().toISOString();
      await db.run(
        `INSERT INTO feedback (id, "toolId", "userId", username, rating, content, "createdAt")
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [id, toolId, req.user!.id, req.user!.username, rating, content, createdAt]
      );
      res.status(201).json({ id, toolId, userId: req.user!.id, username: req.user!.username, rating, content, createdAt });
    } catch (err) {
      console.error('Create feedback error:', err);
      res.status(500).json({ message: '创建反馈失败' });
    }
  }
);

export default router;
