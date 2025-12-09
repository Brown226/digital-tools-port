import React, { useState, useEffect, useRef } from 'react';
import { X, FileText, Download, ZoomIn, ZoomOut, ChevronLeft, ChevronRight, RotateCcw, Loader2 } from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import { marked } from 'marked';

// 设置PDF.js的worker路径，使用本地worker文件
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.entry.js', import.meta.url).href;

interface ManualModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  url: string;
  onDownload?: (url: string, title: string) => void;
}

export const ManualModal: React.FC<ManualModalProps> = ({ isOpen, onClose, title, url, onDownload }) => {
  if (!isOpen) return null;

  const [fileType, setFileType] = useState<'pdf' | 'markdown' | 'unknown'>('unknown');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // PDF相关状态
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [pdfPageNum, setPdfPageNum] = useState(1);
  const [pdfNumPages, setPdfNumPages] = useState(0);
  const [pdfScale, setPdfScale] = useState(1.0);
  const pdfCanvasRef = useRef<HTMLCanvasElement>(null);
  const pdfContainerRef = useRef<HTMLDivElement>(null);

  // Markdown相关状态
  const [markdownContent, setMarkdownContent] = useState('');
  const [markdownHtml, setMarkdownHtml] = useState('');

  // 检测文件类型
  useEffect(() => {
    if (url) {
      const ext = url.toLowerCase().split('.').pop();
      if (ext === 'pdf') {
        setFileType('pdf');
      } else if (ext === 'md' || ext === 'markdown') {
        setFileType('markdown');
      } else {
        setFileType('unknown');
      }
    }
  }, [url]);

  // 加载PDF文件
  useEffect(() => {
    if (fileType === 'pdf') {
      const loadPdf = async () => {
        setIsLoading(true);
        setError(null);
        try {
          // 构建完整的PDF URL
          const apiBase = import.meta.env.VITE_API_BASE || 'http://localhost:4000';
          const fullUrl = url.startsWith('http') ? url : `${apiBase}${url}`;
          
          const doc = await pdfjsLib.getDocument(fullUrl).promise;
          setPdfDoc(doc);
          setPdfNumPages(doc.numPages);
          setPdfPageNum(1);
        } catch (err) {
          console.error('加载PDF失败:', err);
          setError('加载PDF文件失败，请检查文件是否损坏或格式正确');
        } finally {
          setIsLoading(false);
        }
      };
      loadPdf();
    }
  }, [fileType, url]);

  // 加载Markdown文件
  useEffect(() => {
    if (fileType === 'markdown') {
      const loadMarkdown = async () => {
        setIsLoading(true);
        setError(null);
        try {
          // 构建完整的Markdown URL
          const apiBase = import.meta.env.VITE_API_BASE || 'http://localhost:4000';
          const fullUrl = url.startsWith('http') ? url : `${apiBase}${url}`;
          
          const response = await fetch(fullUrl);
          if (!response.ok) {
            throw new Error('文件加载失败');
          }
          const content = await response.text();
          setMarkdownContent(content);
          
          // 解析Markdown为HTML
          const html = marked(content);
          setMarkdownHtml(html);
        } catch (err) {
          console.error('加载Markdown失败:', err);
          setError('加载Markdown文件失败，请检查文件是否损坏或格式正确');
        } finally {
          setIsLoading(false);
        }
      };
      loadMarkdown();
    }
  }, [fileType, url]);

  // 渲染PDF页面
  useEffect(() => {
    if (pdfDoc && pdfCanvasRef.current) {
      const renderPage = async () => {
        const page = await pdfDoc.getPage(pdfPageNum);
        const canvas = pdfCanvasRef.current!;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        
        const viewport = page.getViewport({ scale: pdfScale });
        canvas.height = viewport.height;
        canvas.width = viewport.width;
        
        const renderContext = {
          canvasContext: ctx,
          viewport: viewport
        };
        
        await page.render(renderContext).promise;
      };
      renderPage();
    }
  }, [pdfDoc, pdfPageNum, pdfScale]);

  // PDF操作函数
  const handlePrevPage = () => {
    if (pdfPageNum > 1) {
      setPdfPageNum(pdfPageNum - 1);
    }
  };

  const handleNextPage = () => {
    if (pdfPageNum < pdfNumPages) {
      setPdfPageNum(pdfPageNum + 1);
    }
  };

  const handleZoomIn = () => {
    setPdfScale(pdfScale + 0.1);
  };

  const handleZoomOut = () => {
    if (pdfScale > 0.2) {
      setPdfScale(pdfScale - 0.1);
    }
  };

  const handleResetZoom = () => {
    setPdfScale(1.0);
  };

  const handleGoToPage = (pageNum: number) => {
    if (pageNum >= 1 && pageNum <= pdfNumPages) {
      setPdfPageNum(pageNum);
    }
  };

  const handleDownloadClick = () => {
    if (onDownload) {
      onDownload(url, title);
    }
  };

  // 渲染PDF阅读器
  const renderPdfViewer = () => {
    return (
      <div className="flex-1 flex flex-col bg-white">
        {/* PDF工具栏 */}
        <div className="p-3 bg-slate-100 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <button 
              onClick={handlePrevPage} 
              disabled={pdfPageNum <= 1}
              className="p-2 rounded hover:bg-slate-200 disabled:opacity-50 disabled:cursor-not-allowed"
              title="上一页"
            >
              <ChevronLeft size={20} />
            </button>
            <button 
              onClick={handleNextPage} 
              disabled={pdfPageNum >= pdfNumPages}
              className="p-2 rounded hover:bg-slate-200 disabled:opacity-50 disabled:cursor-not-allowed"
              title="下一页"
            >
              <ChevronRight size={20} />
            </button>
            
            <span className="text-sm text-slate-600 mx-2">
              第 {pdfPageNum} / {pdfNumPages} 页
            </span>
          </div>
          
          <div className="flex items-center space-x-2">
            <button 
              onClick={handleZoomOut} 
              disabled={pdfScale <= 0.2}
              className="p-2 rounded hover:bg-slate-200 disabled:opacity-50 disabled:cursor-not-allowed"
              title="缩小"
            >
              <ZoomOut size={20} />
            </button>
            <span className="text-sm text-slate-600">
              {Math.round(pdfScale * 100)}%
            </span>
            <button 
              onClick={handleZoomIn} 
              disabled={pdfScale >= 3.0}
              className="p-2 rounded hover:bg-slate-200 disabled:opacity-50 disabled:cursor-not-allowed"
              title="放大"
            >
              <ZoomIn size={20} />
            </button>
            <button 
              onClick={handleResetZoom}
              className="p-2 rounded hover:bg-slate-200"
              title="重置缩放"
            >
              <RotateCcw size={20} />
            </button>
          </div>
        </div>
        
        {/* PDF渲染区域 */}
        <div 
          ref={pdfContainerRef}
          className="flex-1 overflow-auto p-4 flex items-center justify-center bg-slate-50"
        >
          {isLoading ? (
            <div className="flex flex-col items-center justify-center h-full">
              <Loader2 size={48} className="animate-spin text-blue-600 mb-4" />
              <p className="text-slate-600">加载PDF文件中...</p>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center h-full text-center p-8">
              <div className="text-red-500 text-4xl mb-4">❌</div>
              <h3 className="text-xl font-bold text-slate-800 mb-2">加载失败</h3>
              <p className="text-slate-600 mb-4">{error}</p>
              <button 
                onClick={handleDownloadClick}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg flex items-center hover:bg-blue-700"
              >
                <Download size={16} className="mr-2"/> 下载原文件
              </button>
            </div>
          ) : (
            <div className="relative">
              <canvas ref={pdfCanvasRef} className="border border-slate-200 shadow-sm" />
            </div>
          )}
        </div>
      </div>
    );
  };

  // 渲染Markdown阅读器
  const renderMarkdownViewer = () => {
    return (
      <div className="flex-1 bg-white overflow-hidden flex flex-col">
        {/* Markdown工具栏 */}
        <div className="p-3 bg-slate-100 border-b border-slate-200 flex items-center justify-between">
          <div className="text-sm text-slate-600">
            Markdown 预览
          </div>
        </div>
        
        {/* Markdown渲染区域 */}
        <div className="flex-1 overflow-auto p-8">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center h-full">
              <Loader2 size={48} className="animate-spin text-blue-600 mb-4" />
              <p className="text-slate-600">加载Markdown文件中...</p>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center h-full text-center p-8">
              <div className="text-red-500 text-4xl mb-4">❌</div>
              <h3 className="text-xl font-bold text-slate-800 mb-2">加载失败</h3>
              <p className="text-slate-600 mb-4">{error}</p>
              <button 
                onClick={handleDownloadClick}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg flex items-center hover:bg-blue-700"
              >
                <Download size={16} className="mr-2"/> 下载原文件
              </button>
            </div>
          ) : (
            <div className="max-w-4xl mx-auto">
              <div 
                className="markdown-body"
                dangerouslySetInnerHTML={{ __html: markdownHtml }}
              />
            </div>
          )}
        </div>
      </div>
    );
  };

  // 渲染未知文件类型
  const renderUnknownFile = () => {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-white text-center p-8">
        <div className="text-yellow-500 text-4xl mb-4">⚠️</div>
        <h3 className="text-xl font-bold text-slate-800 mb-2">不支持的文件类型</h3>
        <p className="text-slate-600 mb-4">
          当前不支持预览该类型的文件。请下载原文件查看。
        </p>
        <button 
          onClick={handleDownloadClick}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg flex items-center hover:bg-blue-700"
        >
          <Download size={16} className="mr-2"/> 下载原文件
        </button>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl w-full max-w-4xl h-[85vh] flex flex-col shadow-2xl animate-fade-in">
        <div className="flex justify-between items-center p-4 border-b border-slate-200 bg-slate-50 rounded-t-xl">
          <div className="flex items-center space-x-3">
             <div className="p-2 bg-blue-100 rounded-lg text-blue-600">
               <FileText size={20} />
             </div>
             <div>
                <h3 className="text-lg font-bold text-slate-800">{title}</h3>
                <p className="text-xs text-slate-500">在线预览模式</p>
             </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
            <X size={24} className="text-slate-500" />
          </button>
        </div>

        <div className="flex-1 overflow-hidden bg-slate-100">
          {/* 根据文件类型渲染不同的阅读器 */}
          {fileType === 'pdf' && renderPdfViewer()}
          {fileType === 'markdown' && renderMarkdownViewer()}
          {fileType === 'unknown' && renderUnknownFile()}
        </div>

        <div className="p-4 border-t border-slate-200 bg-white rounded-b-xl flex justify-end">
           <button onClick={onClose} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg mr-2">关闭</button>
           <button 
             onClick={handleDownloadClick}
             className="px-4 py-2 bg-blue-600 text-white rounded-lg flex items-center hover:bg-blue-700"
           >
              <Download size={16} className="mr-2"/> 下载原文件
           </button>
        </div>
      </div>
    </div>
  );
};
