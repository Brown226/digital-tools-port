import { Router } from 'express';
import { db } from '../db';
import bcrypt from 'bcryptjs';
import { v4 as uuid } from 'uuid';
import { signToken } from '../utils/jwt';
import { UserRole } from '../types';
import { requireAuth, AuthedRequest } from '../middleware/auth';

const router = Router();

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: '邮箱和密码必填' });

    const user = await db.get('SELECT * FROM users WHERE email = $1', [email]);
    if (!user) return res.status(401).json({ message: '邮箱或密码错误' });

    const ok = bcrypt.compareSync(password, user.passwordHash);
    if (!ok) return res.status(401).json({ message: '邮箱或密码错误' });

    const token = signToken({ sub: user.id, role: user.role, username: user.username });
    const { passwordHash, ...safeUser } = user;
    return res.json({ token, user: safeUser });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ message: '登录失败' });
  }
});

router.post('/register', async (req, res) => {
  try {
    const { email, password, realName, department } = req.body;
    if (!email || !password) return res.status(400).json({ message: '邮箱和密码必填' });

    const exists = await db.get('SELECT 1 FROM users WHERE email = $1', [email]);
    if (exists) return res.status(409).json({ message: '邮箱已注册' });

    const countRow = await db.get<{ count: string }>('SELECT COUNT(*) as count FROM users');
    const count = parseInt(countRow!.count);
    const role = count === 0 ? UserRole.ADMIN : UserRole.USER;
    const id = uuid();
    const username = email.split('@')[0];
    const passwordHash = bcrypt.hashSync(password, 10);

    await db.run(
      `INSERT INTO users (id, username, "realName", department, email, "passwordHash", role, avatar, "joinedAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [id, username, realName || null, department || null, email, passwordHash, role, '', new Date().toISOString()]
    );

    const token = signToken({ sub: id, role, username });
    return res.status(201).json({
      token,
      user: { id, username, realName, department, email, role, avatar: '', joinedAt: new Date().toISOString() },
    });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ message: '注册失败' });
  }
});

router.get('/me', requireAuth, async (req: AuthedRequest, res) => {
  try {
    const user = await db.get('SELECT id, username, "realName", department, email, role, avatar, "joinedAt" FROM users WHERE id = $1', [req.user!.id]);
    if (!user) return res.status(404).json({ message: '用户不存在' });
    return res.json({ user });
  } catch (err) {
    console.error('Get me error:', err);
    return res.status(500).json({ message: '获取用户信息失败' });
  }
});

export default router;
