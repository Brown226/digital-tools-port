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
  async (_req, res) => {
    try {
      const users = await db.all(
        'SELECT id, username, "realName", department, email, role, avatar, "joinedAt" FROM users ORDER BY "joinedAt" DESC'
      );
      res.json(users);
    } catch (err) {
      console.error('Get users error:', err);
      res.status(500).json({ message: '获取用户列表失败' });
    }
  }
);

router.patch(
  '/:id/role',
  requireAuth,
  requireRole([UserRole.ADMIN]),
  audit('user:updateRole', (req) => `id=${req.params.id};role=${req.body?.role}`),
  async (req: AuthedRequest, res) => {
    try {
      const { id } = req.params;
      const { role } = req.body;
      if (!role) return res.status(400).json({ message: 'role 必填' });
      const exists = await db.get('SELECT id FROM users WHERE id = $1', [id]);
      if (!exists) return res.status(404).json({ message: '用户不存在' });
      await db.run('UPDATE users SET role = $1 WHERE id = $2', [role, id]);
      res.status(204).end();
    } catch (err) {
      console.error('Update role error:', err);
      res.status(500).json({ message: '更新角色失败' });
    }
  }
);

router.put(
  '/:id',
  requireAuth,
  audit('user:update', (req) => `id=${req.params.id}`),
  async (req: AuthedRequest, res) => {
    try {
      const { id } = req.params;
      const { username, realName, department, password } = req.body;

      const user = await db.get('SELECT id FROM users WHERE id = $1', [id]);
      if (!user) return res.status(404).json({ message: '用户不存在' });

      if (req.user?.id !== id && req.user?.role !== UserRole.ADMIN) {
        return res.status(403).json({ message: '没有权限修改其他用户信息' });
      }

      if (!username || !realName || !department) {
        return res.status(400).json({ message: '用户名、真实姓名和部门信息为必填项' });
      }

      if (password) {
        const passwordHash = bcrypt.hashSync(password, 10);
        await db.run(
          'UPDATE users SET username = $1, "realName" = $2, department = $3, "passwordHash" = $4 WHERE id = $5',
          [username, realName, department, passwordHash, id]
        );
      } else {
        await db.run(
          'UPDATE users SET username = $1, "realName" = $2, department = $3 WHERE id = $4',
          [username, realName, department, id]
        );
      }

      const updatedUser = await db.get(
        'SELECT id, username, "realName", department, email, role, avatar, "joinedAt" FROM users WHERE id = $1',
        [id]
      );

      res.json(updatedUser);
    } catch (err) {
      console.error('Update user error:', err);
      res.status(500).json({ message: '更新用户信息失败' });
    }
  }
);

export default router;
