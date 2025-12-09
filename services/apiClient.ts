const API_BASE = import.meta.env.VITE_API_BASE || '';

let token: string | null = typeof localStorage !== 'undefined' ? localStorage.getItem('auth_token') : null;

export const setToken = (next: string | null) => {
  token = next;
  if (typeof localStorage === 'undefined') return;
  if (next) localStorage.setItem('auth_token', next);
  else localStorage.removeItem('auth_token');
};

type RequestOptions = RequestInit & { skipAuth?: boolean };

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (!options.skipAuth && token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (res.status === 401) {
    setToken(null);
    throw new Error('未登录或登录已过期');
  }
  if (!res.ok) {
    const msg = await res.text();
    throw new Error(msg || '请求失败');
  }
  return res.status === 204 ? (undefined as any) : res.json();
}

export const uploadFile = async (file: File): Promise<{ url: string; filename: string; size: number }> => {
  const form = new FormData();
  form.append('file', file);
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${API_BASE}/files/upload`, { method: 'POST', body: form, headers });
  if (!res.ok) {
    const msg = await res.text();
    throw new Error(msg || '上传失败');
  }
  return res.json();
};

export const getToken = () => token;

