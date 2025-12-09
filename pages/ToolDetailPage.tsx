import React from 'react';
import { ArrowLeft, History, Plus, Eye, Download, Send, Star, ShieldAlert } from 'lucide-react';
import { Tool, Feedback, ToolVersion } from '../types';
import { ManualModal } from '../components/ManualModal';

interface Props {
  tool: Tool & { versions: ToolVersion[] };
  hasWriteAccess: boolean;
  feedbacks: Feedback[];
  feedbackRating: number;
  feedbackContent: string;
  onSetFeedbackRating: (n: number) => void;
  onSetFeedbackContent: (v: string) => void;
  onSubmitFeedback: (e: React.FormEvent) => void;
  onBack: () => void;
  onAddVersion: () => void;
  onViewManual: (url: string, title: string) => void;
  onDownload: (fileUrl: string, fileName: string, fileType: '软件' | '说明书', versionStr: string) => void;
  onManualDownload?: (url: string, title: string) => void;
  manualViewer: { isOpen: boolean; title: string; url: string };
  closeModal: () => void;
  closeManual: () => void;
  renderAddModal: React.ReactNode;
}

export const ToolDetailPage: React.FC<Props> = ({
  tool,
  hasWriteAccess,
  feedbacks,
  feedbackRating,
  feedbackContent,
  onSetFeedbackRating,
  onSetFeedbackContent,
  onSubmitFeedback,
  onBack,
  onAddVersion,
  onViewManual,
  onDownload,
  onManualDownload,
  manualViewer,
  closeManual,
  renderAddModal,
}) => {
  return (
    <div className="animate-fade-in pb-10">
      <button onClick={onBack} className="mb-6 flex items-center text-slate-500 hover:text-slate-800 transition-colors">
        <ArrowLeft size={18} className="mr-2" /> 返回列表
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200">
            <div className="flex items-start justify-between">
              <div className="flex items-center space-x-4">
                <div className="w-16 h-16 rounded-xl bg-blue-50 flex items-center justify-center text-4xl border border-blue-100">
                  {tool.icon || '🛠️'}
                </div>
                <div>
                  <h1 className="text-3xl font-bold text-slate-900">{tool.name}</h1>
                  <span className="inline-block px-3 py-1 mt-2 bg-slate-100 text-slate-600 rounded-full text-xs font-semibold">
                    {tool.category}
                  </span>
                </div>
              </div>
              {hasWriteAccess && (
                <button
                  onClick={onAddVersion}
                  className="flex items-center space-x-2 px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors text-sm font-medium"
                >
                  <Plus size={16} />
                  <span>发布新版本</span>
                </button>
              )}
            </div>
            <div className="mt-6">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide mb-2">工具介绍</h3>
              <p className="text-slate-600 leading-relaxed">{tool.description}</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex items-center space-x-2">
              <History className="text-slate-400" />
              <h3 className="font-bold text-slate-900">版本历史记录</h3>
            </div>
            <div className="divide-y divide-slate-100">
              {[...tool.versions].map((ver, idx) => (
                <div key={ver.id} className={`p-6 hover:bg-slate-50 transition-colors ${idx === 0 ? 'bg-blue-50/30' : ''}`}>
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex items-center space-x-3">
                      <span className="font-mono font-bold text-lg text-slate-800">v{ver.version}</span>
                      {idx === 0 && <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs font-bold rounded uppercase">最新</span>}
                      <span className="text-xs text-slate-400">发布于 {new Date(ver.createdAt).toLocaleDateString()}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      {ver.manualUrl && (
                        <button
                          onClick={() => onViewManual(ver.manualUrl!, `${tool.name}-v${ver.version}-说明书`)}
                          className="flex items-center space-x-1 text-xs font-medium text-slate-500 hover:text-blue-600 px-3 py-1.5 rounded border border-slate-200 hover:border-blue-300 bg-white transition-colors"
                        >
                          <Eye size={14} />
                          <span>预览说明书</span>
                        </button>
                      )}
                      <button
                        onClick={() => onDownload(ver.fileUrl, `${tool.name}-v${ver.version}`, '软件', ver.version)}
                        className="flex items-center space-x-1 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 px-3 py-1.5 rounded transition-colors shadow-sm"
                      >
                        <Download size={14} />
                        <span>下载软件 ({ver.size})</span>
                      </button>
                    </div>
                  </div>
                  <div className="mt-3 pl-2 border-l-2 border-slate-200">
                    <p className="text-sm text-slate-600 whitespace-pre-line leading-relaxed">{ver.changelog}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-6 border-b border-slate-100">
              <h3 className="font-bold text-slate-900">用户反馈与评价</h3>
            </div>

            <div className="p-6 space-y-6">
              {feedbacks.length > 0 ? (
                feedbacks.map((fb) => (
                  <div key={fb.id} className="flex space-x-4">
                    <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center shrink-0">
                      <ShieldAlert size={20} className="text-slate-400" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-1">
                        <span className="font-medium text-slate-900">{fb.username}</span>
                        <span className="text-slate-300 text-xs">•</span>
                        <span className="text-xs text-slate-400">{new Date(fb.createdAt).toLocaleDateString()}</span>
                      </div>
                      <div className="flex text-yellow-400 mb-2">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} size={12} fill={i < fb.rating ? 'currentColor' : 'none'} className={i < fb.rating ? '' : 'text-slate-200'} />
                        ))}
                      </div>
                      <p className="text-sm text-slate-700">{fb.content}</p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-center text-slate-400 text-sm py-4">暂无反馈，快来发表第一条评价吧！</p>
              )}
            </div>

            <div className="p-6 bg-slate-50 border-t border-slate-100">
              <h4 className="text-sm font-bold text-slate-700 mb-3">提交您的反馈</h4>
              <form onSubmit={onSubmitFeedback}>
                <div className="mb-3 flex items-center space-x-2">
                  <span className="text-sm text-slate-600">评分：</span>
                  <div className="flex space-x-1 cursor-pointer">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        size={20}
                        onClick={() => onSetFeedbackRating(star)}
                        className={`${star <= feedbackRating ? 'text-yellow-400 fill-yellow-400' : 'text-slate-300'}`}
                      />
                    ))}
                  </div>
                </div>
                <textarea
                  required
                  value={feedbackContent}
                  onChange={(e) => onSetFeedbackContent(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none mb-3"
                  placeholder="您对这个工具有什么建议或发现了什么Bug？"
                  rows={3}
                />
                <button type="submit" className="px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 transition-colors flex items-center">
                  <Send size={14} className="mr-2" /> 提交反馈
                </button>
              </form>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <h3 className="font-bold text-slate-900 mb-4">快速统计</h3>
            <div className="space-y-4">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">版本总数</span>
                <span className="font-medium">{tool.versions.length}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">最后更新</span>
                <span className="font-medium">{new Date(tool.updatedAt).toLocaleDateString()}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">维护者</span>
                <span className="font-medium text-blue-600">团队管理员</span>
              </div>
            </div>
          </div>

          {!hasWriteAccess && (
            <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 flex items-start space-x-3">
              <ShieldAlert className="text-blue-600 shrink-0" size={20} />
              <div>
                <h4 className="text-sm font-bold text-blue-800 mb-1">访客模式</h4>
                <p className="text-xs text-blue-600">您当前处于只读模式，仅可浏览、下载软件及查阅文档。如需上传权限请联系管理员。</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {renderAddModal}
      <ManualModal 
        isOpen={manualViewer.isOpen} 
        onClose={closeManual} 
        title={manualViewer.title} 
        url={manualViewer.url} 
        onDownload={onManualDownload} 
      />
    </div>
  );
};

