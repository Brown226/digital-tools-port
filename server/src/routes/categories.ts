import { Router } from 'express';
import { db } from '../db';
import { requireAuth, requireRole, AuthedRequest } from '../middleware/auth';
import { UserRole } from '../types';
import { audit } from '../middleware/audit';

const router = Router();

router.get('/', (_req, res) => {
  const rows = db.prepare('SELECT name FROM categories ORDER BY name').all();
  res.json(rows.map((r) => r.name));
});

router.post(
  '/',
  requireAuth,
  requireRole([UserRole.ADMIN, UserRole.SECONDARY_ADMIN]),
  audit('category:create', (req) => `name=${req.body?.name}`),
  (req: AuthedRequest, res) => {
    const { name } = req.body;
    if (!name) return res.status(400).json({ message: 'name 必填' });
    try {
      db.prepare('INSERT INTO categories (name) VALUES (?)').run(name);
      res.status(201).json({ name });
    } catch (err) {
      res.status(409).json({ message: '分类已存在' });
    }
  }
);

router.delete(
  '/:name',
  requireAuth,
  requireRole([UserRole.ADMIN, UserRole.SECONDARY_ADMIN]),
  audit('category:delete', (req) => `name=${req.params.name}`),
  (req, res) => {
    const name = req.params.name;
    const inUse = db.prepare('SELECT 1 FROM tools WHERE category = ? LIMIT 1').get(name);
    if (inUse) return res.status(400).json({ message: '分类已被使用，无法删除' });
    const result = db.prepare('DELETE FROM categories WHERE name = ?').run(name);
    if (result.changes === 0) return res.status(404).json({ message: '未找到分类' });
    res.status(204).end();
  }
);

export default router;

