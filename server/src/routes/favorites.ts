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
  (req: AuthedRequest, res) => {
    const favorites = db
      .prepare(`
        SELECT f.*, t.id as toolId, t.name, t.description, t.category, t.versions, t.authorId, t.icon, t.updatedAt 
        FROM favorites f 
        JOIN tools t ON f.toolId = t.id 
        WHERE f.userId = ? 
        ORDER BY f.createdAt DESC
      `)
      .all(req.user?.id);
    res.json(favorites);
  }
);

// 检查工具是否被收藏
router.get(
  '/check/:toolId',
  requireAuth,
  (req: AuthedRequest, res) => {
    const { toolId } = req.params;
    const favorite = db
      .prepare('SELECT id FROM favorites WHERE userId = ? AND toolId = ?')
      .get(req.user?.id, toolId);
    res.json({ isFavorite: !!favorite });
  }
);

// 添加收藏
router.post(
  '/',
  requireAuth,
  audit('favorite:add', (req) => `toolId=${req.body?.toolId}`),
  (req: AuthedRequest, res) => {
    const { toolId } = req.body;
    if (!toolId) return res.status(400).json({ message: 'toolId 必填' });
    
    // 检查工具是否存在
    const tool = db.prepare('SELECT id FROM tools WHERE id = ?').get(toolId);
    if (!tool) return res.status(404).json({ message: '工具不存在' });
    
    // 检查是否已经收藏
    const existing = db.prepare('SELECT id FROM favorites WHERE userId = ? AND toolId = ?').get(req.user?.id, toolId);
    if (existing) return res.status(400).json({ message: '已经收藏该工具' });
    
    // 添加收藏
    const id = uuid();
    db.prepare(`INSERT INTO favorites (id, userId, toolId, createdAt) VALUES (?, ?, ?, ?)`)
      .run(id, req.user?.id, toolId, new Date().toISOString());
    
    res.status(201).json({ id, message: '收藏成功' });
  }
);

// 取消收藏
router.delete(
  '/:toolId',
  requireAuth,
  audit('favorite:remove', (req) => `toolId=${req.params?.toolId}`),
  (req: AuthedRequest, res) => {
    const { toolId } = req.params;
    db.prepare('DELETE FROM favorites WHERE userId = ? AND toolId = ?')
      .run(req.user?.id, toolId);
    res.json({ message: '取消收藏成功' });
  }
);

export default router;
