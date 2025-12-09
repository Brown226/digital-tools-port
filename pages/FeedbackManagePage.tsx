import React from 'react';
import { MessageSquare, TrendingUp, Star, Eye } from 'lucide-react';
import { Feedback, Tool } from '../types';

interface Props {
  tools: Tool[];
  feedbacks: Feedback[];
}

export const FeedbackManagePage: React.FC<Props> = ({ tools, feedbacks }) => {
  const feedbackGroups: Record<string, Feedback[]> = {};
  feedbacks.forEach((fb) => {
    if (!feedbackGroups[fb.toolId]) {
      feedbackGroups[fb.toolId] = [];
    }
    feedbackGroups[fb.toolId].push(fb);
  });
  const toolIds = Object.keys(feedbackGroups);

  return (
    <div className="space-y-8 pb-10">
      {toolIds.length === 0 && (
        <div className="text-center py-12 bg-white rounded-xl border border-dashed border-slate-300">
          <MessageSquare className="mx-auto text-slate-300 mb-3" size={48} />
          <h3 className="text-lg font-medium text-slate-900">暂无任何反馈</h3>
          <p className="text-slate-500">用户提交的评价将会显示在这里</p>
        </div>
      )}

      {toolIds.map((toolId) => {
        const tool = tools.find((t) => t.id === toolId);
        const list = feedbackGroups[toolId];
        const avgRating = (list.reduce((acc, curr) => acc + curr.rating, 0) / list.length).toFixed(1);

        return (
          <div key={toolId} className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-5 bg-slate-50 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center border border-slate-200 text-2xl shadow-sm">
                  {tool?.icon || '📦'}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">{tool?.name || '已删除的工具'}</h3>
                  <span className="inline-block px-2 py-0.5 bg-slate-200 text-slate-600 text-xs rounded-full mt-1">{tool?.category || '未知分类'}</span>
                </div>
              </div>

              <div className="flex items-center space-x-6">
                <div className="flex items-center space-x-2">
                  <TrendingUp className="text-blue-500" size={18} />
                  <div>
                    <div className="text-xs text-slate-500">平均评分</div>
                    <div className="font-bold text-slate-900 flex items-center">
                      {avgRating} <Star size={12} className="ml-1 text-yellow-400 fill-yellow-400" />
                    </div>
                  </div>
                </div>
                <div className="h-8 w-px bg-slate-300 hidden md:block"></div>
                <div>
                  <div className="text-xs text-slate-500">反馈总数</div>
                  <div className="font-bold text-slate-900">{list.length} 条</div>
                </div>
              </div>
            </div>

            <div className="divide-y divide-slate-100">
              {list.map((fb) => (
                <div key={fb.id} className="p-6 hover:bg-slate-50 transition-colors">
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center space-x-2">
                      <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center">
                        <Eye size={14} className="text-slate-500" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900">{fb.username}</p>
                        <p className="text-xs text-slate-400">{new Date(fb.createdAt).toLocaleString()}</p>
                      </div>
                    </div>
                    <div className="flex">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} size={14} fill={i < fb.rating ? 'currentColor' : 'none'} className={i < fb.rating ? 'text-yellow-400' : 'text-slate-200'} />
                      ))}
                    </div>
                  </div>
                  <div className="pl-10">
                    <p className="text-slate-700 text-sm leading-relaxed bg-slate-50/50 p-3 rounded-lg border border-slate-100">{fb.content}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
};

