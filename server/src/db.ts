import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { config } from './config';
import { UserRole } from './types';
import bcrypt from 'bcryptjs';
import { v4 as uuid } from 'uuid';

const dbDir = path.dirname(config.dbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

export const db = new Database(config.dbPath);

db.pragma('foreign_keys = ON');

db.prepare(`
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL,
  realName TEXT,
  department TEXT,
  email TEXT UNIQUE NOT NULL,
  passwordHash TEXT NOT NULL,
  role TEXT NOT NULL,
  avatar TEXT,
  joinedAt TEXT NOT NULL
)`).run();

db.prepare(`
CREATE TABLE IF NOT EXISTS categories (
  name TEXT PRIMARY KEY
)`).run();

db.prepare(`
CREATE TABLE IF NOT EXISTS tools (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  authorId TEXT NOT NULL,
  icon TEXT,
  updatedAt TEXT NOT NULL,
  FOREIGN KEY (category) REFERENCES categories(name),
  FOREIGN KEY (authorId) REFERENCES users(id)
)`).run();

db.prepare(`
CREATE TABLE IF NOT EXISTS tool_versions (
  id TEXT PRIMARY KEY,
  toolId TEXT NOT NULL,
  version TEXT NOT NULL,
  changelog TEXT NOT NULL,
  fileUrl TEXT NOT NULL,
  manualUrl TEXT,
  createdAt TEXT NOT NULL,
  size TEXT NOT NULL,
  FOREIGN KEY (toolId) REFERENCES tools(id) ON DELETE CASCADE
)`).run();

db.prepare(`
CREATE TABLE IF NOT EXISTS feedback (
  id TEXT PRIMARY KEY,
  toolId TEXT NOT NULL,
  userId TEXT NOT NULL,
  username TEXT NOT NULL,
  rating INTEGER NOT NULL,
  content TEXT NOT NULL,
  createdAt TEXT NOT NULL,
  FOREIGN KEY (toolId) REFERENCES tools(id),
  FOREIGN KEY (userId) REFERENCES users(id)
)`).run();

db.prepare(`
CREATE TABLE IF NOT EXISTS download_logs (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL,
  username TEXT NOT NULL,
  toolId TEXT NOT NULL,
  toolName TEXT NOT NULL,
  version TEXT NOT NULL,
  type TEXT NOT NULL,
  downloadedAt TEXT NOT NULL,
  FOREIGN KEY (toolId) REFERENCES tools(id),
  FOREIGN KEY (userId) REFERENCES users(id)
)`).run();

db.prepare(`
CREATE TABLE IF NOT EXISTS favorites (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL,
  toolId TEXT NOT NULL,
  createdAt TEXT NOT NULL,
  FOREIGN KEY (userId) REFERENCES users(id),
  FOREIGN KEY (toolId) REFERENCES tools(id),
  UNIQUE(userId, toolId)
)`).run();

db.prepare(`
CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  userId TEXT,
  action TEXT NOT NULL,
  details TEXT,
  createdAt TEXT NOT NULL
)`).run();

const hasUsers = db.prepare('SELECT COUNT(*) as count FROM users').get().count > 0;
if (!hasUsers) {
  const adminId = uuid();
  const hash = bcrypt.hashSync('123', 10);
  db.prepare(`INSERT INTO users (id, username, realName, department, email, passwordHash, role, avatar, joinedAt)
    VALUES (@id, @username, @realName, @department, @email, @passwordHash, @role, @avatar, @joinedAt)
  `).run({
    id: adminId,
    username: 'admin',
    realName: '张三',
    department: '数字化管理科',
    email: 'admin@team.com',
    passwordHash: hash,
    role: UserRole.ADMIN,
    avatar: '/admin-avatar.svg',
    joinedAt: new Date(Date.now() - 86400000 * 365).toISOString(),
  });

  const secondId = uuid();
  db.prepare(`INSERT INTO users (id, username, realName, department, email, passwordHash, role, avatar, joinedAt)
    VALUES (@id, @username, @realName, @department, @email, @passwordHash, @role, @avatar, @joinedAt)
  `).run({
    id: secondId,
    username: 'ops_li',
    realName: '李四',
    department: '运维保障部',
    email: 'ops@team.com',
    passwordHash: hash,
    role: UserRole.SECONDARY_ADMIN,
    avatar: '/secondary-admin-avatar.svg',
    joinedAt: new Date(Date.now() - 86400000 * 60).toISOString(),
  });

  const userId = uuid();
  db.prepare(`INSERT INTO users (id, username, realName, department, email, passwordHash, role, avatar, joinedAt)
    VALUES (@id, @username, @realName, @department, @email, @passwordHash, @role, @avatar, @joinedAt)
  `).run({
    id: userId,
    username: 'dev_wang',
    realName: '王小明',
    department: '研发一部',
    email: 'dev@team.com',
    passwordHash: hash,
    role: UserRole.USER,
    avatar: '/user-avatar.svg',
    joinedAt: new Date(Date.now() - 86400000 * 30).toISOString(),
  });
}

// 根据角色为所有用户分配对应头像
db.prepare('UPDATE users SET avatar = CASE role WHEN ? THEN ? WHEN ? THEN ? WHEN ? THEN ? END').run(
  UserRole.ADMIN, '/admin-avatar.svg',
  UserRole.SECONDARY_ADMIN, '/secondary-admin-avatar.svg',
  UserRole.USER, '/user-avatar.svg'
);

const hasCategories = db.prepare('SELECT COUNT(*) as count FROM categories').get().count > 0;
if (!hasCategories) {
  const defaultCategories = ['前端开发', '后端 & API', '移动端', '效率工具', '运维 & 部署', 'UI/UX 设计', '核电专用工具'];
  const insertCat = db.prepare('INSERT INTO categories (name) VALUES (?)');
  db.transaction(() => {
    defaultCategories.forEach((name) => insertCat.run(name));
  })();
}

const hasTools = db.prepare('SELECT COUNT(*) as count FROM tools').get().count > 0;
if (!hasTools) {
  const admin = db.prepare('SELECT id FROM users WHERE email = ?').get('admin@team.com') as { id: string };
  const toolId = uuid();
  const insertTool = db.prepare(`INSERT INTO tools (id, name, description, category, authorId, icon, updatedAt)
    VALUES (@id, @name, @description, @category, @authorId, @icon, @updatedAt)`);
  const insertVer = db.prepare(`INSERT INTO tool_versions (id, toolId, version, changelog, fileUrl, manualUrl, createdAt, size)
    VALUES (@id, @toolId, @version, @changelog, @fileUrl, @manualUrl, @createdAt, @size)`);
  insertTool.run({
    id: toolId,
    name: '日志分析专家 (Log Parser)',
    description: '服务器日志分析工具，支持错误模式提取与可视化。',
    category: '后端 & API',
    authorId: admin?.id,
    icon: '📊',
    updatedAt: new Date().toISOString(),
  });
  insertVer.run({
    id: uuid(),
    toolId,
    version: '1.0.0',
    changelog: '初始版本发布，支持基础的 CSV 解析。',
    fileUrl: '#',
    manualUrl: '#',
    createdAt: new Date(Date.now() - 86400000 * 10).toISOString(),
    size: '12MB',
  });
  insertVer.run({
    id: uuid(),
    toolId,
    version: '1.1.0',
    changelog: '新增 JSON 日志格式支持，性能提升。',
    fileUrl: '#',
    manualUrl: '#',
    createdAt: new Date().toISOString(),
    size: '14MB',
  });
}

