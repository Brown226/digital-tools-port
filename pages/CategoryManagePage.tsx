import React from 'react';
import { Tag, Trash2 } from 'lucide-react';

interface Props {
  categories: string[];
  newCategoryName: string;
  setNewCategoryName: (v: string) => void;
  onAdd: () => void;
  onDelete: (name: string) => void;
}

export const CategoryManagePage: React.FC<Props> = ({ categories, newCategoryName, setNewCategoryName, onAdd, onDelete }) => {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <h3 className="text-lg font-bold text-slate-800 mb-4">添加新分类</h3>
        <div className="flex gap-4">
          <input
            type="text"
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            placeholder="输入分类名称..."
            className="flex-1 border border-slate-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
          />
          <button
            onClick={onAdd}
            disabled={!newCategoryName.trim()}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            添加
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 bg-slate-50 border-b border-slate-200 font-medium text-slate-700">现有分类列表</div>
        <div className="divide-y divide-slate-100">
          {categories.map((cat, idx) => (
            <div key={idx} className="p-4 flex items-center justify-between hover:bg-slate-50">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                  <Tag size={18} />
                </div>
                <span className="font-medium text-slate-800">{cat}</span>
              </div>
              <button
                onClick={() => onDelete(cat)}
                className="text-slate-400 hover:text-red-600 p-2 hover:bg-red-50 rounded-lg transition-colors"
                title="删除分类"
              >
                <Trash2 size={18} />
              </button>
            </div>
          ))}
          {categories.length === 0 && <div className="p-8 text-center text-slate-400">暂无分类</div>}
        </div>
      </div>
    </div>
  );
};

