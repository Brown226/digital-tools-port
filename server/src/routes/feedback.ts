import { Router } from 'express';
import { db } from '../db';
import { AuthedRequest, requireAuth } from '../middleware/auth';
import { audit } from '../middleware/audit';
import { v4 as uuid } from 'uuid';

const router = Router();

router.get('/', (req, res) => {
  const { toolId } = req.query;
  if (toolId) {
    const rows = db
      .prepare('SELECT * FROM feedback WHERE toolId = ? ORDER BY createdAt DESC')
      .all(String(toolId));
    return res.json(rows);
  }
  const all = db.prepare('SELECT * FROM feedback ORDER BY createdAt DESC').all();
  res.json(all);
});

router.post(
  '/',
  requireAuth,
  audit('feedback:create', (req) => `toolId=${req.body?.toolId}`),
  (req: AuthedRequest, res) => {
    const { toolId, rating, content } = req.body;
    if (!toolId || !rating || !content) return res.status(400).json({ message: '缺少必填字段' });
    const tool = db.prepare('SELECT name FROM tools WHERE id = ?').get(toolId);
    if (!tool) return res.status(404).json({ message: '工具不存在' });
    const id = uuid();
    const createdAt = new Date().toISOString();
    db.prepare(
      `INSERT INTO feedback (id, toolId, userId, username, rating, content, createdAt)
       VALUES (@id,@toolId,@userId,@username,@rating,@content,@createdAt)`
    ).run({
      id,
      toolId,
      userId: req.user!.id,
      username: req.user!.username,
      rating,
      content,
      createdAt,
    });
    res.status(201).json({ id, toolId, userId: req.user!.id, username: req.user!.username, rating, content, createdAt });
  }
);

export default router;

