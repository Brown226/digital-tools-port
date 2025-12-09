import React, { useState } from 'react';
import { ArrowLeft, Save, AlertCircle, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { User } from '../types';

interface UserProfilePageProps {
  user: User;
  onUpdate: (userData: Partial<User>) => Promise<void>;
  onBack: () => void;
}

export const UserProfilePage: React.FC<UserProfilePageProps> = ({ user, onUpdate, onBack }) => {
  const [formData, setFormData] = useState({
    username: user.username,
    realName: user.realName || '',
    department: user.department || '',
    password: '',
    confirmPassword: ''
  });
  
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isConfirmPasswordVisible, setIsConfirmPasswordVisible] = useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    // 清除对应字段的错误
    if (errors[name]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
    // 清除成功消息
    if (successMessage) {
      setSuccessMessage('');
    }
  };

  const validateForm = (): boolean => {
    const newErrors: { [key: string]: string } = {};

    // 用户名验证
    if (!formData.username.trim()) {
      newErrors.username = '用户名不能为空';
    } else if (formData.username.length < 3) {
      newErrors.username = '用户名长度不能少于3个字符';
    }

    // 真实姓名验证
    if (!formData.realName.trim()) {
      newErrors.realName = '真实姓名不能为空';
    }

    // 部门验证
    if (!formData.department.trim()) {
      newErrors.department = '部门信息不能为空';
    }

    // 密码验证
    if (formData.password) {
      if (formData.password.length < 8) {
        newErrors.password = '密码长度不能少于8个字符';
      } else if (formData.password !== formData.confirmPassword) {
        newErrors.confirmPassword = '两次输入的密码不一致';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    setSuccessMessage('');

    try {
      const updateData: Partial<User> = {
        username: formData.username,
        realName: formData.realName,
        department: formData.department
      };

      // 只有在密码不为空时才更新密码
      if (formData.password) {
        updateData.password = formData.password;
      }

      await onUpdate(updateData);
      setSuccessMessage('用户信息更新成功');
      // 清空密码字段
      setFormData(prev => ({ ...prev, password: '', confirmPassword: '' }));
    } catch (error: any) {
      setErrors({ submit: error?.message || '更新失败，请重试' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* 页面标题和返回按钮 */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <button
            onClick={onBack}
            className="p-2 rounded-lg hover:bg-slate-100 transition-colors text-slate-600"
          >
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-2xl font-bold text-slate-900">用户信息修改</h1>
        </div>
      </div>

      {/* 表单卡片 */}
      <div className="bg-white rounded-2xl shadow-lg p-8 border border-slate-200">
        {/* 成功提示 */}
        {successMessage && (
          <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center space-x-2 text-green-700">
            <CheckCircle2 size={20} />
            <span className="font-medium">{successMessage}</span>
          </div>
        )}

        {/* 提交错误提示 */}
        {errors.submit && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center space-x-2 text-red-700">
            <AlertCircle size={20} />
            <span className="font-medium">{errors.submit}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* 用户名 */}
          <div className="space-y-2">
            <label htmlFor="username" className="block text-sm font-medium text-slate-700">
              用户名 <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="username"
              name="username"
              value={formData.username}
              onChange={handleInputChange}
              className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:outline-none transition-all ${
                errors.username 
                  ? 'border-red-500 focus:ring-red-200 bg-red-50' 
                  : 'border-slate-200 focus:ring-blue-500 focus:border-transparent'
              }`}
              placeholder="请输入用户名"
            />
            {errors.username && (
              <div className="flex items-center space-x-1 text-red-500 text-sm">
                <AlertCircle size={14} />
                <span>{errors.username}</span>
              </div>
            )}
          </div>

          {/* 真实姓名 */}
          <div className="space-y-2">
            <label htmlFor="realName" className="block text-sm font-medium text-slate-700">
              真实姓名 <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="realName"
              name="realName"
              value={formData.realName}
              onChange={handleInputChange}
              className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:outline-none transition-all ${
                errors.realName 
                  ? 'border-red-500 focus:ring-red-200 bg-red-50' 
                  : 'border-slate-200 focus:ring-blue-500 focus:border-transparent'
              }`}
              placeholder="请输入真实姓名"
            />
            {errors.realName && (
              <div className="flex items-center space-x-1 text-red-500 text-sm">
                <AlertCircle size={14} />
                <span>{errors.realName}</span>
              </div>
            )}
          </div>

          {/* 部门 */}
          <div className="space-y-2">
            <label htmlFor="department" className="block text-sm font-medium text-slate-700">
              部门信息 <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="department"
              name="department"
              value={formData.department}
              onChange={handleInputChange}
              className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:outline-none transition-all ${
                errors.department 
                  ? 'border-red-500 focus:ring-red-200 bg-red-50' 
                  : 'border-slate-200 focus:ring-blue-500 focus:border-transparent'
              }`}
              placeholder="请输入部门信息"
            />
            {errors.department && (
              <div className="flex items-center space-x-1 text-red-500 text-sm">
                <AlertCircle size={14} />
                <span>{errors.department}</span>
              </div>
            )}
          </div>

          {/* 密码 */}
          <div className="space-y-2">
            <label htmlFor="password" className="block text-sm font-medium text-slate-700">
              密码 <span className="text-slate-500 text-xs">(留空表示不修改)</span>
            </label>
            <div className="relative">
              <input
                type={isPasswordVisible ? 'text' : 'password'}
                id="password"
                name="password"
                value={formData.password}
                onChange={handleInputChange}
                className={`w-full px-4 py-2.5 pr-10 border rounded-lg focus:ring-2 focus:outline-none transition-all ${
                  errors.password 
                    ? 'border-red-500 focus:ring-red-200 bg-red-50' 
                    : 'border-slate-200 focus:ring-blue-500 focus:border-transparent'
                }`}
                placeholder="请输入密码（至少8位）"
                aria-label={isPasswordVisible ? '密码（可见）' : '密码（隐藏）'}
              />
              <button
                type="button"
                onClick={() => setIsPasswordVisible(!isPasswordVisible)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors p-1 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-white"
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
            {errors.password && (
              <div className="flex items-center space-x-1 text-red-500 text-sm">
                <AlertCircle size={14} />
                <span>{errors.password}</span>
              </div>
            )}
          </div>

          {/* 确认密码 */}
          <div className="space-y-2">
            <label htmlFor="confirmPassword" className="block text-sm font-medium text-slate-700">
              确认密码
            </label>
            <div className="relative">
              <input
                type={isConfirmPasswordVisible ? 'text' : 'password'}
                id="confirmPassword"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleInputChange}
                className={`w-full px-4 py-2.5 pr-10 border rounded-lg focus:ring-2 focus:outline-none transition-all ${
                  errors.confirmPassword 
                    ? 'border-red-500 focus:ring-red-200 bg-red-50' 
                    : 'border-slate-200 focus:ring-blue-500 focus:border-transparent'
                }`}
                placeholder="请再次输入密码"
                aria-label={isConfirmPasswordVisible ? '确认密码（可见）' : '确认密码（隐藏）'}
              />
              <button
                type="button"
                onClick={() => setIsConfirmPasswordVisible(!isConfirmPasswordVisible)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors p-1 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-white"
                aria-label={isConfirmPasswordVisible ? '隐藏确认密码' : '显示确认密码'}
                aria-pressed={isConfirmPasswordVisible}
              >
                {isConfirmPasswordVisible ? (
                  <EyeOff size={18} className="transition-transform duration-200 ease-in-out" />
                ) : (
                  <Eye size={18} className="transition-transform duration-200 ease-in-out" />
                )}
              </button>
            </div>
            {errors.confirmPassword && (
              <div className="flex items-center space-x-1 text-red-500 text-sm">
                <AlertCircle size={14} />
                <span>{errors.confirmPassword}</span>
              </div>
            )}
          </div>

          {/* 操作按钮 */}
          <div className="flex items-center justify-end space-x-4 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onBack}
              className="px-6 py-2.5 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 transition-colors font-medium"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-lg shadow-blue-200 transition-all font-medium flex items-center space-x-2 disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <Save size={18} />
              )}
              <span>{isSubmitting ? '保存中...' : '保存修改'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
