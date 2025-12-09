import React, { useState } from 'react';
import { AlertCircle, Atom, ShieldAlert, Eye, EyeOff } from 'lucide-react';

type AuthMode = 'LOGIN' | 'REGISTER';

interface AuthPageProps {
  mode: AuthMode;
  onLogin: (email: string, password: string) => Promise<void>;
  onRegister: (payload: { email: string; password: string; realName: string; department: string }) => Promise<void>;
  switchMode: (mode: AuthMode) => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ mode, onLogin, onRegister, switchMode }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [realName, setRealName] = useState('');
  const [department, setDepartment] = useState('');
  const [error, setError] = useState('');
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const isLogin = mode === 'LOGIN';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (isLogin) {
        await onLogin(email, password);
      } else {
        if (!realName || !department) {
          setError('请完善个人信息（姓名和部门）');
          return;
        }
        await onRegister({ email, password, realName, department });
      }
      setError('');
      setPassword('');
    } catch (err: any) {
      setError(err?.message || '操作失败');
    }
  };

  return (
    <div className="min-h-screen relative flex flex-col items-center justify-center overflow-hidden">
      <div className="absolute inset-0 z-0">
        <img
          src="/login-background.jpg"
          alt="Background"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"></div>
      </div>

      <div className="absolute top-0 w-full bg-red-950/90 text-red-50 text-center py-2 text-xs font-bold tracking-wider uppercase shadow-md flex items-center justify-center border-b border-red-800 z-50">
        <ShieldAlert className="w-4 h-4 mr-2 text-yellow-500" />
        本系统严禁上传和处理涉密信息
      </div>

      <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl shadow-2xl w-full max-w-md p-8 relative z-10 mx-4">
        <div className="text-center mb-8">
          <div className="mx-auto w-16 h-16 bg-white rounded-xl flex items-center justify-center mb-4 shadow-lg relative">
            <img
              src="/logo.jpg"
              alt="CNPE"
              className="w-10 h-10 object-contain"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
            />
          </div>

          <h1 className="text-3xl font-bold text-white mb-1 tracking-tight">数智工具港</h1>
          <p className="text-xs text-blue-200 font-bold uppercase tracking-widest mb-4">中核工程河北分公司|CNPE</p>

          <p className="text-slate-300">{isLogin ? '请登录以访问内部资源' : '创建新的团队成员账户'}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLogin && (
            <>
              <div>
                <label className="block text-sm font-medium text-blue-100 mb-1">真实姓名</label>
                <input
                  type="text"
                  required
                  className="w-full bg-slate-800/50 border border-slate-600 rounded-lg px-4 py-2 text-white placeholder-slate-400 focus:ring-2 focus:ring-blue-400 focus:outline-none focus:border-transparent transition-all"
                  placeholder="例如：张三"
                  value={realName}
                  onChange={(e) => setRealName(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-blue-100 mb-1">部门名称</label>
                <input
                  type="text"
                  required
                  className="w-full bg-slate-800/50 border border-slate-600 rounded-lg px-4 py-2 text-white placeholder-slate-400 focus:ring-2 focus:ring-blue-400 focus:outline-none focus:border-transparent transition-all"
                  placeholder="例如：数字化管理科"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-sm font-medium text-blue-100 mb-1">电子邮箱</label>
            <input
              type="email"
              required
              className="w-full bg-slate-800/50 border border-slate-600 rounded-lg px-4 py-2 text-white placeholder-slate-400 focus:ring-2 focus:ring-blue-400 focus:outline-none focus:border-transparent transition-all"
              placeholder="name@team.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-blue-100 mb-1">密码</label>
            <div className="relative">
              <input
                type={isPasswordVisible ? 'text' : 'password'}
                required
                className="w-full bg-slate-800/50 border border-slate-600 rounded-lg px-4 py-2 pr-10 text-white placeholder-slate-400 focus:ring-2 focus:ring-blue-400 focus:outline-none focus:border-transparent transition-all"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-label={isPasswordVisible ? '密码（可见）' : '密码（隐藏）'}
              />
              <button
                type="button"
                onClick={() => setIsPasswordVisible(!isPasswordVisible)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors p-1 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-slate-800"
                aria-label={isPasswordVisible ? '隐藏密码' : '显示密码'}
                aria-pressed={isPasswordVisible}
              >
                {isPasswordVisible ? (
                  <EyeOff size={18} className="transition-transform duration-200 ease-in-out" />
                ) : (
                  <Eye size={18} className="transition-transform duration-200 ease-in-out" />
                )}
              </button>
            </div>
          </div>
          {error && (
            <p className="text-red-300 text-sm bg-red-900/50 border border-red-800 p-2 rounded flex items-center">
              <AlertCircle size={14} className="mr-1" /> {error}
            </p>
          )}
          <button
            type="submit"
            className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-2.5 rounded-lg transition-colors shadow-lg shadow-blue-900/50 mt-2"
          >
            {isLogin ? '立即登录' : '注册账户'}
          </button>
        </form>

        <div className="mt-6 text-center text-sm">
          <button
            onClick={() => {
              switchMode(isLogin ? 'REGISTER' : 'LOGIN');
              setError('');
              setPassword('');
            }}
            className="text-blue-300 hover:text-white hover:underline transition-colors"
          >
            {isLogin ? '没有账号？点击注册' : '已有账号？点击登录'}
          </button>
        </div>
      </div>

      <div className="absolute bottom-4 right-6 text-white/40 flex items-center space-x-2 select-none z-10">
        <Atom size={14} />
        <span className="text-xs font-medium">设计管理部数字化管理科出品</span>
      </div>
    </div>
  );
};

