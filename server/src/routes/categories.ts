import { Router } from 'express';
import { db } from '../db';
import { requireAuth, requireRole, AuthedRequest } from '../middleware/auth';
import { UserRole } from '../types';
import { audit } from '../middleware/audit';

const router = Router();

router.get('/', async (_req, res) => {
  try {
    const rows = await db.all<{ name: string }>('SELECT name FROM categories ORDER BY name');
    res.json(rows.map((r) => r.name));
  } catch (err) {
    console.error('Get categories error:', err);
    res.status(500).json({ message: '获取分类失败' });
  }
});

router.post(
  '/',
  requireAuth,
  requireRole([UserRole.ADMIN, UserRole.SECONDARY_ADMIN]),
  audit('category:create', (req) => `name=${req.body?.name}`),
  async (req: AuthedRequest, res) => {
    const { name } = req.body;
    if (!name) return res.status(400).json({ message: 'name 必填' });
    try {
      await db.run('INSERT INTO categories (name) VALUES ($1)', [name]);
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
  async (req, res) => {
    try {
      const name = req.params.name;
      const inUse = await db.get('SELECT 1 FROM tools WHERE category = $1 LIMIT 1', [name]);
      if (inUse) return res.status(400).json({ message: '分类已被使用，无法删除' });
      const result = await db.run('DELETE FROM categories WHERE name = $1', [name]);
      if (result.changes === 0) return res.status(404).json({ message: '未找到分类' });
      res.status(204).end();
    } catch (err) {
      console.error('Delete category error:', err);
      res.status(500).json({ message: '删除分类失败' });
    }
  }
);

export default router;
