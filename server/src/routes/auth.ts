import { Router } from 'express';
import { db } from '../db';
import bcrypt from 'bcryptjs';
import { v4 as uuid } from 'uuid';
import { signToken } from '../utils/jwt';
import { UserRole } from '../types';
import { requireAuth, AuthedRequest } from '../middleware/auth';

const router = Router();

router.post('/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ message: '邮箱和密码必填' });

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user) return res.status(401).json({ message: '邮箱或密码错误' });

  const ok = bcrypt.compareSync(password, user.passwordHash);
  if (!ok) return res.status(401).json({ message: '邮箱或密码错误' });

  const token = signToken({ sub: user.id, role: user.role, username: user.username });
  const { passwordHash, ...safeUser } = user;
  return res.json({ token, user: safeUser });
});

router.post('/register', (req, res) => {
  const { email, password, realName, department } = req.body;
  if (!email || !password) return res.status(400).json({ message: '邮箱和密码必填' });

  const exists = db.prepare('SELECT 1 FROM users WHERE email = ?').get(email);
  if (exists) return res.status(409).json({ message: '邮箱已注册' });

  const count = db.prepare('SELECT COUNT(*) as count FROM users').get().count as number;
  const role = count === 0 ? UserRole.ADMIN : UserRole.USER;
  const id = uuid();
  const username = email.split('@')[0];
  const passwordHash = bcrypt.hashSync(password, 10);

  db.prepare(`INSERT INTO users (id, username, realName, department, email, passwordHash, role, avatar, joinedAt)
    VALUES (@id, @username, @realName, @department, @email, @passwordHash, @role, @avatar, @joinedAt)
  `).run({
    id,
    username,
    realName,
    department,
    email,
    passwordHash,
    role,
    avatar: '',
    joinedAt: new Date().toISOString(),
  });

  const token = signToken({ sub: id, role, username });
  return res.status(201).json({
    token,
    user: { id, username, realName, department, email, role, avatar: '', joinedAt: new Date().toISOString() },
  });
});

router.get('/me', requireAuth, (req: AuthedRequest, res) => {
  const user = db.prepare('SELECT id, username, realName, department, email, role, avatar, joinedAt FROM users WHERE id = ?')
    .get(req.user!.id);
  if (!user) return res.status(404).json({ message: '用户不存在' });
  return res.json({ user });
});

export default router;

