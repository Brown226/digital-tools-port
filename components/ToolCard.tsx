import React from 'react';
import { Tool } from '../types';
import { Download, Clock, ChevronRight, Heart } from 'lucide-react';

interface ToolCardProps {
  tool: Tool;
  onClick: (tool: Tool) => void;
  onToggleFavorite: (toolId: string, isFavorite: boolean) => void;
}

export const ToolCard: React.FC<ToolCardProps> = ({ tool, onClick, onToggleFavorite }) => {
  const latestVersion = tool.versions.length > 0 ? tool.versions[tool.versions.length - 1] : null;

  const handleFavoriteToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    onToggleFavorite(tool.id, !!tool.isFavorite);
  };

  return (
    <div 
      onClick={() => onClick(tool)}
      className="group bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md hover:border-blue-300 transition-all cursor-pointer flex flex-col h-full"
    >
      <div className="p-5 flex-1">
        <div className="flex justify-between items-start mb-3">
          <div className="w-12 h-12 rounded-lg bg-slate-100 flex items-center justify-center text-2xl border border-slate-200 group-hover:bg-blue-50 group-hover:border-blue-200 transition-colors">
            {tool.icon || '🛠️'}
          </div>
          <div className="flex items-center space-x-2">
            <span className="px-2 py-1 text-xs font-medium text-slate-500 bg-slate-100 rounded-full">
              {tool.category}
            </span>
            <button
              onClick={handleFavoriteToggle}
              className="p-1.5 hover:bg-slate-100 rounded-full transition-colors"
              aria-label={tool.isFavorite ? '取消收藏' : '添加收藏'}
            >
              <Heart
                size={18}
                className={`transition-colors ${tool.isFavorite ? 'fill-red-500 text-red-500' : 'text-slate-400 hover:text-red-500'}`}
              />
            </button>
          </div>
        </div>
        
        <h3 className="text-lg font-bold text-slate-900 mb-1 group-hover:text-blue-600 transition-colors">
          {tool.name}
        </h3>
        <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed mb-3">
          {tool.description}
        </p>
        
        {/* 显示标签 */}
        {tool.tags && tool.tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-auto">
            {tool.tags.map((tag, index) => (
              <span 
                key={index} 
                className="px-2 py-0.5 text-xs bg-blue-50 text-blue-700 rounded-full border border-blue-200"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between text-xs text-slate-500 rounded-b-xl">
        <div className="flex items-center space-x-1">
          <Clock size={14} />
          <span>{latestVersion ? `v${latestVersion.version}` : '暂无版本'}</span>
        </div>
        <div className="flex items-center text-blue-600 font-medium opacity-0 group-hover:opacity-100 transition-opacity">
          查看详情 <ChevronRight size={14} />
        </div>
      </div>
    </div>
  );
};