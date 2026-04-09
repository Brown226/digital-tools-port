import { Pool, QueryResult } from 'pg';
import { config } from './config';
import { UserRole } from './types';
import bcrypt from 'bcryptjs';
import { v4 as uuid } from 'uuid';

// 创建 PostgreSQL 连接池
export const pool = new Pool({
  host: config.pgHost,
  port: config.pgPort,
  user: config.pgUser,
  password: config.pgPassword,
  database: config.pgDatabase,
});

pool.on('connect', () => {
  console.log('PostgreSQL connected');
});

pool.on('error', (err) => {
  console.error('PostgreSQL connection error:', err);
});

// ─── 兼容层：提供类似 better-sqlite3 的便捷方法 ───

export const db = {
  /** 执行查询，返回所有行 */
  async all<T = any>(sql: string, params?: any[]): Promise<T[]> {
    const { rows } = await pool.query(sql, params);
    return rows as T[];
  },

  /** 执行查询，返回第一行 */
  async get<T = any>(sql: string, params?: any[]): Promise<T | undefined> {
    const { rows } = await pool.query(sql, params);
    return (rows[0] as T) ?? undefined;
  },

  /** 执行写操作，返回 { changes: rowCount } */
  async run(sql: string, params?: any[]): Promise<{ changes: number }> {
    const result: QueryResult = await pool.query(sql, params);
    return { changes: result.rowCount ?? 0 };
  },

  /** 在事务中执行操作 */
  async transaction<T>(fn: (client: any) => Promise<T>): Promise<T> {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const result = await fn(client);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },
};

// ─── 初始化数据库表 ───

export async function initDatabase() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL,
      "realName" TEXT,
      department TEXT,
      email TEXT UNIQUE NOT NULL,
      "passwordHash" TEXT NOT NULL,
      role TEXT NOT NULL,
      avatar TEXT,
      "joinedAt" TEXT NOT NULL
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS categories (
      name TEXT PRIMARY KEY
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS tools (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL,
      "authorId" TEXT NOT NULL,
      icon TEXT,
      "updatedAt" TEXT NOT NULL,
      FOREIGN KEY (category) REFERENCES categories(name),
      FOREIGN KEY ("authorId") REFERENCES users(id)
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS tool_versions (
      id TEXT PRIMARY KEY,
      "toolId" TEXT NOT NULL,
      version TEXT NOT NULL,
      changelog TEXT NOT NULL,
      "fileUrl" TEXT NOT NULL,
      "manualUrl" TEXT,
      "createdAt" TEXT NOT NULL,
      size TEXT NOT NULL,
      FOREIGN KEY ("toolId") REFERENCES tools(id) ON DELETE CASCADE
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS feedback (
      id TEXT PRIMARY KEY,
      "toolId" TEXT NOT NULL,
      "userId" TEXT NOT NULL,
      username TEXT NOT NULL,
      rating INTEGER NOT NULL,
      content TEXT NOT NULL,
      "createdAt" TEXT NOT NULL,
      FOREIGN KEY ("toolId") REFERENCES tools(id),
      FOREIGN KEY ("userId") REFERENCES users(id)
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS download_logs (
      id TEXT PRIMARY KEY,
      "userId" TEXT NOT NULL,
      username TEXT NOT NULL,
      "toolId" TEXT NOT NULL,
      "toolName" TEXT NOT NULL,
      version TEXT NOT NULL,
      type TEXT NOT NULL,
      "downloadedAt" TEXT NOT NULL,
      FOREIGN KEY ("toolId") REFERENCES tools(id),
      FOREIGN KEY ("userId") REFERENCES users(id)
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS favorites (
      id TEXT PRIMARY KEY,
      "userId" TEXT NOT NULL,
      "toolId" TEXT NOT NULL,
      "createdAt" TEXT NOT NULL,
      FOREIGN KEY ("userId") REFERENCES users(id),
      FOREIGN KEY ("toolId") REFERENCES tools(id),
      UNIQUE("userId", "toolId")
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      "userId" TEXT,
      action TEXT NOT NULL,
      details TEXT,
      "createdAt" TEXT NOT NULL
    )
  `);

  // ─── 初始化种子数据 ───

  const hasUsers = await db.get<{ count: string }>('SELECT COUNT(*) as count FROM users');
  if (parseInt(hasUsers!.count) === 0) {
    const hash = bcrypt.hashSync('123', 10);
    const adminId = uuid();
    await db.run(
      `INSERT INTO users (id, username, "realName", department, email, "passwordHash", role, avatar, "joinedAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [adminId, 'admin', '张三', '数字化管理科', 'admin@team.com', hash, UserRole.ADMIN, '/admin-avatar.svg', new Date(Date.now() - 86400000 * 365).toISOString()]
    );

    const secondId = uuid();
    await db.run(
      `INSERT INTO users (id, username, "realName", department, email, "passwordHash", role, avatar, "joinedAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [secondId, 'ops_li', '李四', '运维保障部', 'ops@team.com', hash, UserRole.SECONDARY_ADMIN, '/secondary-admin-avatar.svg', new Date(Date.now() - 86400000 * 60).toISOString()]
    );

    const userId = uuid();
    await db.run(
      `INSERT INTO users (id, username, "realName", department, email, "passwordHash", role, avatar, "joinedAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [userId, 'dev_wang', '王小明', '研发一部', 'dev@team.com', hash, UserRole.USER, '/user-avatar.svg', new Date(Date.now() - 86400000 * 30).toISOString()]
    );
  }

  // 根据角色分配头像
  await db.run(
    `UPDATE users SET avatar = CASE role WHEN $1 THEN $2 WHEN $3 THEN $4 WHEN $5 THEN $6 END`,
    [UserRole.ADMIN, '/admin-avatar.svg', UserRole.SECONDARY_ADMIN, '/secondary-admin-avatar.svg', UserRole.USER, '/user-avatar.svg']
  );

  const hasCategories = await db.get<{ count: string }>('SELECT COUNT(*) as count FROM categories');
  if (parseInt(hasCategories!.count) === 0) {
    const defaultCategories = ['前端开发', '后端 & API', '移动端', '效率工具', '运维 & 部署', 'UI/UX 设计', '核电专用工具'];
    for (const name of defaultCategories) {
      await db.run('INSERT INTO categories (name) VALUES ($1)', [name]);
    }
  }

  const hasTools = await db.get<{ count: string }>('SELECT COUNT(*) as count FROM tools');
  if (parseInt(hasTools!.count) === 0) {
    const admin = await db.get<{ id: string }>('SELECT id FROM users WHERE email = $1', ['admin@team.com']);
    const toolId = uuid();
    await db.run(
      `INSERT INTO tools (id, name, description, category, "authorId", icon, "updatedAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [toolId, '日志分析专家 (Log Parser)', '服务器日志分析工具，支持错误模式提取与可视化。', '后端 & API', admin?.id, '📊', new Date().toISOString()]
    );
    await db.run(
      `INSERT INTO tool_versions (id, "toolId", version, changelog, "fileUrl", "manualUrl", "createdAt", size)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [uuid(), toolId, '1.0.0', '初始版本发布，支持基础的 CSV 解析。', '#', '#', new Date(Date.now() - 86400000 * 10).toISOString(), '12MB']
    );
    await db.run(
      `INSERT INTO tool_versions (id, "toolId", version, changelog, "fileUrl", "manualUrl", "createdAt", size)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [uuid(), toolId, '1.1.0', '新增 JSON 日志格式支持，性能提升。', '#', '#', new Date().toISOString(), '14MB']
    );
  }

  console.log('Database initialized successfully');
}
