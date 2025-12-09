import React from 'react';
import { ArrowLeft, History, Shield, Trash2, Tag, User as UserIcon } from 'lucide-react';
import { DownloadLog, User, UserRole } from '../types';

interface Props {
  users: User[];
  selectedUserLogs: { user: User; logs: DownloadLog[] } | null;
  hasRootAccess: boolean;
  currentUserId?: string;
  onChangeRole: (userId: string, role: UserRole) => void;
  onSelectLogs: (user: User | null) => void;
}

export const UserManagePage: React.FC<Props> = ({
  users,
  selectedUserLogs,
  hasRootAccess,
  currentUserId,
  onChangeRole,
  onSelectLogs,
}) => {
  if (selectedUserLogs) {
    return (
      <div className="p-6 bg-white rounded-xl shadow-sm border border-slate-200">
        <button onClick={() => onSelectLogs(null)} className="mb-4 flex items-center text-slate-500 hover:text-slate-800">
          <ArrowLeft size={16} className="mr-1" /> 返回用户列表
        </button>
        <div className="flex items-center space-x-3 mb-6 p-4 bg-slate-50 rounded-lg">
          <img src={selectedUserLogs.user.avatar} className="w-12 h-12 rounded-full" alt="avatar" />
          <div>
            <h3 className="font-bold text-lg">{selectedUserLogs.user.realName || selectedUserLogs.user.username}</h3>
            <p className="text-sm text-slate-500">
              {selectedUserLogs.user.department} | {selectedUserLogs.user.email}
            </p>
          </div>
        </div>
        <h4 className="font-bold text-slate-800 mb-4 flex items-center">
          <History size={18} className="mr-2" /> 下载记录
        </h4>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="p-3">工具名称</th>
                <th className="p-3">版本</th>
                <th className="p-3">类型</th>
                <th className="p-3">时间</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {selectedUserLogs.logs.length > 0 ? (
                selectedUserLogs.logs.map((log) => (
                  <tr key={log.id}>
                    <td className="p-3 font-medium">{log.toolName}</td>
                    <td className="p-3">{log.version}</td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded text-xs ${
                          log.type === '软件' ? 'bg-blue-100 text-blue-700' : 'bg-orange-100 text-orange-700'
                        }`}
                      >
                        {log.type}
                      </span>
                    </td>
                    <td className="p-3 text-slate-500">{new Date(log.downloadedAt).toLocaleString()}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="p-4 text-center text-slate-400">
                    暂无下载记录
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
            <tr>
              <th className="p-4">姓名 / 部门</th>
              <th className="p-4">账号信息</th>
              <th className="p-4">当前角色</th>
              {hasRootAccess && <th className="p-4">权限设置</th>}
              <th className="p-4">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-slate-50">
                <td className="p-4">
                  <div className="flex items-center space-x-3">
                    <img src={u.avatar} alt="" className="w-8 h-8 rounded-full bg-slate-200" />
                    <div>
                      <div className="font-bold text-slate-900">{u.realName || u.username}</div>
                      <div className="text-xs text-slate-500">{u.department || '未填写'}</div>
                    </div>
                  </div>
                </td>
                <td className="p-4">
                  <div className="text-sm text-slate-900">{u.username}</div>
                  <div className="text-xs text-slate-500">{u.email}</div>
                </td>
                <td className="p-4">
                  <span
                    className={`px-2 py-1 rounded text-xs font-bold 
                    ${u.role === UserRole.ADMIN ? 'bg-purple-100 text-purple-700' : u.role === UserRole.SECONDARY_ADMIN ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}
                  >
                    {u.role === UserRole.ADMIN ? '超级管理员' : u.role === UserRole.SECONDARY_ADMIN ? '二级管理员' : '普通用户'}
                  </span>
                </td>
                {hasRootAccess && (
                  <td className="p-4">
                    <select
                      disabled={u.id === currentUserId}
                      value={u.role}
                      onChange={(e) => onChangeRole(u.id, e.target.value as UserRole)}
                      className="bg-white border border-slate-300 rounded text-sm px-2 py-1 focus:ring-2 focus:ring-blue-500 outline-none disabled:opacity-50 disabled:bg-slate-100"
                    >
                      <option value={UserRole.USER}>普通用户</option>
                      <option value={UserRole.SECONDARY_ADMIN}>二级管理员</option>
                      <option value={UserRole.ADMIN}>超级管理员</option>
                    </select>
                  </td>
                )}
                <td className="p-4">
                  <button
                    onClick={() => onSelectLogs(u)}
                    className="text-blue-600 hover:text-blue-800 text-sm font-medium hover:underline"
                  >
                    查看下载记录
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!hasRootAccess && (
          <div className="p-4 bg-yellow-50 text-yellow-800 text-sm text-center border-t border-yellow-100">
            <Shield size={14} className="inline mr-1" />
            您是二级管理员：您可以查看用户信息和日志，但无权修改用户角色。
          </div>
        )}
      </div>
    </div>
  );
};

