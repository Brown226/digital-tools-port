import { Router } from 'express';
import { db } from '../db';
import { AuthedRequest, requireAuth } from '../middleware/auth';
import { v4 as uuid } from 'uuid';
import { audit } from '../middleware/audit';

const router = Router();

// 获取用户收藏的工具列表
router.get(
  '/',
  requireAuth,
  async (req: AuthedRequest, res) => {
    try {
      const favorites = await db.all(
        `SELECT f.*, t.id as "toolId", t.name, t.description, t.category, t."authorId", t.icon, t."updatedAt"
         FROM favorites f
         JOIN tools t ON f."toolId" = t.id
         WHERE f."userId" = $1
         ORDER BY f."createdAt" DESC`,
        [req.user?.id]
      );
      res.json(favorites);
    } catch (err) {
      console.error('Get favorites error:', err);
      res.status(500).json({ message: '获取收藏列表失败' });
    }
  }
);

// 检查工具是否被收藏
router.get(
  '/check/:toolId',
  requireAuth,
  async (req: AuthedRequest, res) => {
    try {
      const { toolId } = req.params;
      const favorite = await db.get(
        'SELECT id FROM favorites WHERE "userId" = $1 AND "toolId" = $2',
        [req.user?.id, toolId]
      );
      res.json({ isFavorite: !!favorite });
    } catch (err) {
      console.error('Check favorite error:', err);
      res.status(500).json({ message: '检查收藏状态失败' });
    }
  }
);

// 添加收藏
router.post(
  '/',
  requireAuth,
  audit('favorite:add', (req) => `toolId=${req.body?.toolId}`),
  async (req: AuthedRequest, res) => {
    try {
      const { toolId } = req.body;
      if (!toolId) return res.status(400).json({ message: 'toolId 必填' });

      const tool = await db.get('SELECT id FROM tools WHERE id = $1', [toolId]);
      if (!tool) return res.status(404).json({ message: '工具不存在' });

      const existing = await db.get('SELECT id FROM favorites WHERE "userId" = $1 AND "toolId" = $2', [req.user?.id, toolId]);
      if (existing) return res.status(400).json({ message: '已经收藏该工具' });

      const id = uuid();
      await db.run(
        'INSERT INTO favorites (id, "userId", "toolId", "createdAt") VALUES ($1, $2, $3, $4)',
        [id, req.user?.id, toolId, new Date().toISOString()]
      );

      res.status(201).json({ id, message: '收藏成功' });
    } catch (err) {
      console.error('Add favorite error:', err);
      res.status(500).json({ message: '添加收藏失败' });
    }
  }
);

// 取消收藏
router.delete(
  '/:toolId',
  requireAuth,
  audit('favorite:remove', (req) => `toolId=${req.params?.toolId}`),
  async (req: AuthedRequest, res) => {
    try {
      const { toolId } = req.params;
      await db.run('DELETE FROM favorites WHERE "userId" = $1 AND "toolId" = $2', [req.user?.id, toolId]);
      res.json({ message: '取消收藏成功' });
    } catch (err) {
      console.error('Remove favorite error:', err);
      res.status(500).json({ message: '取消收藏失败' });
    }
  }
);

export default router;
