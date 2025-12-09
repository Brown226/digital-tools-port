import { Router } from 'express';
import { db } from '../db';
import { AuthedRequest, requireAuth, requireRole } from '../middleware/auth';
import { UserRole } from '../types';
import { audit } from '../middleware/audit';
import bcrypt from 'bcryptjs';

const router = Router();

router.get(
  '/',
  requireAuth,
  requireRole([UserRole.ADMIN, UserRole.SECONDARY_ADMIN]),
  (_req, res) => {
    const users = db
      .prepare('SELECT id, username, realName, department, email, role, avatar, joinedAt FROM users ORDER BY joinedAt DESC')
      .all();
    res.json(users);
  }
);

router.patch(
  '/:id/role',
  requireAuth,
  requireRole([UserRole.ADMIN]),
  audit('user:updateRole', (req) => `id=${req.params.id};role=${req.body?.role}`),
  (req: AuthedRequest, res) => {
    const { id } = req.params;
    const { role } = req.body;
    if (!role) return res.status(400).json({ message: 'role 必填' });
    const exists = db.prepare('SELECT id FROM users WHERE id = ?').get(id);
    if (!exists) return res.status(404).json({ message: '用户不存在' });
    db.prepare('UPDATE users SET role = @role WHERE id = @id').run({ role, id });
    res.status(204).end();
  }
);

router.put(
  '/:id',
  requireAuth,
  audit('user:update', (req) => `id=${req.params.id}`),
  (req: AuthedRequest, res) => {
    const { id } = req.params;
    const { username, realName, department, password } = req.body;
    
    // 检查用户是否存在
    const user = db.prepare('SELECT id FROM users WHERE id = ?').get(id);
    if (!user) return res.status(404).json({ message: '用户不存在' });
    
    // 检查是否是当前用户或管理员
    if (req.user?.id !== id && req.user?.role !== UserRole.ADMIN) {
      return res.status(403).json({ message: '没有权限修改其他用户信息' });
    }
    
    // 验证必填字段
    if (!username || !realName || !department) {
      return res.status(400).json({ message: '用户名、真实姓名和部门信息为必填项' });
    }
    
    // 如果有密码，则更新密码（需要哈希处理）
    if (password) {
      const passwordHash = bcrypt.hashSync(password, 10);
      db.prepare(
        'UPDATE users SET username = @username, realName = @realName, department = @department, passwordHash = @passwordHash WHERE id = @id'
      ).run({ username, realName, department, passwordHash, id });
    } else {
      db.prepare(
        'UPDATE users SET username = @username, realName = @realName, department = @department WHERE id = @id'
      ).run({ username, realName, department, id });
    }
    
    // 返回更新后的用户信息
    const updatedUser = db.prepare(
      'SELECT id, username, realName, department, email, role, avatar, joinedAt FROM users WHERE id = ?'
    ).get(id);
    
    res.json(updatedUser);
  }
);

export default router;

