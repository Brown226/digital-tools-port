import React, { useState } from 'react';
import { Search, Plus, Archive, Trash2, Check, AlertCircle } from 'lucide-react';
import { Tool } from '../types';
import { ToolCard } from '../components/ToolCard';

interface DashboardPageProps {
  tools: Tool[];
  filteredTools: Tool[];
  searchQuery: string;
  setSearchQuery: (v: string) => void;
  selectedCategory: string;
  setSelectedCategory: (v: string) => void;
  categories: string[];
  hasWriteAccess: boolean;
  onSelectTool: (tool: Tool) => void;
  onNewTool: () => void;
  onToggleFavorite: (toolId: string, isFavorite: boolean) => void;
  onDeleteTools: (toolIds: string[]) => void;
}

interface DeleteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  selectedCount: number;
}

const DeleteModal: React.FC<DeleteModalProps> = ({ isOpen, onClose, onConfirm, selectedCount }) => {
  if (!isOpen) return null;
  
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl">
        <div className="flex items-center space-x-3 text-red-500 mb-4">
          <AlertCircle size={24} />
          <h3 className="text-xl font-bold">确认删除</h3>
        </div>
        <p className="text-slate-600 mb-6">
          您确定要删除选中的 {selectedCount} 个工具吗？此操作不可恢复。
        </p>
        <div className="flex justify-end space-x-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-slate-600 font-medium hover:bg-slate-100 rounded-lg transition-colors"
          >
            取消
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-2 bg-red-600 text-white font-medium hover:bg-red-700 rounded-lg transition-colors"
          >
            确认删除
          </button>
        </div>
      </div>
    </div>
  );
};

export const DashboardPage: React.FC<DashboardPageProps> = ({
  tools,
  filteredTools,
  searchQuery,
  setSearchQuery,
  selectedCategory,
  setSelectedCategory,
  categories,
  hasWriteAccess,
  onSelectTool,
  onNewTool,
  onToggleFavorite,
  onDeleteTools,
}) => {
  const [selectedToolIds, setSelectedToolIds] = useState<string[]>([]);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showError, setShowError] = useState<string | null>(null);
  
  // 切换单个工具的选择状态
  const handleToggleSelect = (toolId: string) => {
    setSelectedToolIds(prev => {
      if (prev.includes(toolId)) {
        return prev.filter(id => id !== toolId);
      } else {
        return [...prev, toolId];
      }
    });
  };
  
  // 全选/取消全选
  const handleToggleSelectAll = () => {
    if (selectedToolIds.length === filteredTools.length) {
      setSelectedToolIds([]);
    } else {
      setSelectedToolIds(filteredTools.map(tool => tool.id));
    }
  };
  
  // 处理删除
  const handleDelete = () => {
    onDeleteTools(selectedToolIds);
    setShowDeleteModal(false);
    setSelectedToolIds([]);
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 3000);
  };
  
  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-1 items-center space-x-4">
          <div className="relative flex-1 max-w-lg">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
            <input
              type="text"
              placeholder="搜索工具名称或描述..."
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none shadow-sm"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <select
            className="bg-white border border-slate-200 rounded-lg px-4 py-2.5 text-sm font-medium text-slate-700 focus:ring-2 focus:ring-blue-500 outline-none shadow-sm min-w-[140px]"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
          >
            <option value="ALL">全部分类</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        {hasWriteAccess && (
          <div className="flex items-center space-x-3">
            <button
              onClick={onNewTool}
              className="flex items-center justify-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg shadow-lg shadow-blue-200 transition-all font-medium"
            >
              <Plus size={20} />
              <span>上传新工具</span>
            </button>
            
            {selectedToolIds.length > 0 && (
              <button
                onClick={() => setShowDeleteModal(true)}
                className="flex items-center justify-center space-x-2 bg-red-600 hover:bg-red-700 text-white px-5 py-2.5 rounded-lg shadow-lg shadow-red-200 transition-all font-medium"
              >
                <Trash2 size={20} />
                <span>删除 ({selectedToolIds.length})</span>
              </button>
            )}
          </div>
        )}
      </div>
      
      {/* 选择工具栏 */}
      {hasWriteAccess && filteredTools.length > 0 && (
        <div className="flex items-center justify-between bg-slate-50 p-4 rounded-xl border border-slate-200">
          <div className="flex items-center space-x-3">
            <input
              type="checkbox"
              checked={selectedToolIds.length === filteredTools.length && filteredTools.length > 0}
              onChange={handleToggleSelectAll}
              className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
            />
            <label className="text-sm font-medium text-slate-700">
              全选 ({selectedToolIds.length}/{filteredTools.length})
            </label>
          </div>
          
          {selectedToolIds.length > 0 && (
            <button
              onClick={() => setSelectedToolIds([])}
              className="text-sm text-slate-600 hover:text-slate-800 font-medium transition-colors"
            >
              取消选择
            </button>
          )}
        </div>
      )}

      {filteredTools.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredTools.map((tool) => (
            <div key={tool.id} className="relative">
              {/* 选择复选框 */}
              {hasWriteAccess && (
                <div className="absolute top-3 left-3 z-10">
                  <div className="relative">
                    <input
                      type="checkbox"
                      checked={selectedToolIds.includes(tool.id)}
                      onChange={() => handleToggleSelect(tool.id)}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <div className="w-5 h-5 bg-white rounded border border-slate-300 shadow-md flex items-center justify-center hover:border-blue-500 transition-colors cursor-pointer">
                      {selectedToolIds.includes(tool.id) && (
                        <Check size={14} className="text-blue-600" />
                      )}
                    </div>
                  </div>
                </div>
              )}
              
              <ToolCard 
                tool={tool} 
                onClick={(t) => onSelectTool(t)} 
                onToggleFavorite={onToggleFavorite} 
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-slate-300">
          <div className="mx-auto w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
            <Archive className="text-slate-400" size={32} />
          </div>
          <h3 className="text-lg font-medium text-slate-900">未找到相关工具</h3>
          <p className="text-slate-500 mt-1">请尝试调整搜索关键词或分类筛选</p>
        </div>
      )}
      
      {/* 删除确认模态框 */}
      <DeleteModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleDelete}
        selectedCount={selectedToolIds.length}
      />
      
      {/* 成功提示 */}
      {showSuccess && (
        <div className="fixed bottom-6 right-6 bg-emerald-500 text-white px-4 py-2 rounded-lg shadow-lg flex items-center space-x-2">
          <Check size={16} />
          <span>工具删除成功</span>
        </div>
      )}
      
      {/* 错误提示 */}
      {showError && (
        <div className="fixed bottom-6 right-6 bg-red-500 text-white px-4 py-2 rounded-lg shadow-lg flex items-center space-x-2">
          <AlertCircle size={16} />
          <span>{showError}</span>
        </div>
      )}
    </div>
  );
};
