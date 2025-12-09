
import React, { useState, useEffect, useMemo } from 'react';
import { Layout } from './components/Layout';
import { User, Tool, UserRole, ToolVersion, Feedback, DownloadLog } from './types';
import { AddToolModal } from './components/AddToolModal';
import { ManualModal } from './components/ManualModal';
import { authApi, categoryApi, toolApi, feedbackApi, logApi, fileApi, session, roleHelper, favoriteApi } from './services/api';
import { usersApi } from './services/usersApi';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { CategoryManagePage } from './pages/CategoryManagePage';
import { UserManagePage } from './pages/UserManagePage';
import { FeedbackManagePage } from './pages/FeedbackManagePage';
import { ToolDetailPage } from './pages/ToolDetailPage';
import { UserProfilePage } from './pages/UserProfilePage';

type Route = 'LOGIN' | 'REGISTER' | 'DASHBOARD' | 'TOOL_DETAIL' | 'USER_MANAGE' | 'FEEDBACK_MANAGE' | 'CATEGORY_MANAGE' | 'USER_PROFILE';

type ToolWithVersions = Tool & { versions: ToolVersion[] };

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [route, setRoute] = useState<Route>('LOGIN');
  const [selectedToolId, setSelectedToolId] = useState<string | null>(null);
  
  const [tools, setTools] = useState<ToolWithVersions[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [categories, setCategories] = useState<string[]>([]);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTool, setEditingTool] = useState<ToolWithVersions | undefined>(undefined);

  const [manualViewer, setManualViewer] = useState<{ isOpen: boolean; title: string; url: string }>({
    isOpen: false,
    title: '',
    url: '',
  });

  const [feedbackContent, setFeedbackContent] = useState('');
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [toolFeedbacks, setToolFeedbacks] = useState<Feedback[]>([]);

  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [selectedUserLogs, setSelectedUserLogs] = useState<{ user: User; logs: DownloadLog[] } | null>(null);
  const [allFeedbacks, setAllFeedbacks] = useState<Feedback[]>([]);

  const [newCategoryName, setNewCategoryName] = useState('');

  const hasWriteAccess = roleHelper.hasWriteAccess(user);
  const hasRootAccess = roleHelper.hasRootAccess(user);

  const selectedTool = useMemo(() => tools.find((t) => t.id === selectedToolId), [tools, selectedToolId]);

  const filteredTools = useMemo(() => {
    return tools.filter((t) => {
      // 搜索匹配：名称、描述或标签
      const matchesSearch = searchQuery ? (
        t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (t.tags && t.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase())))
      ) : true;
      
      // 分类匹配
      const matchesCategory = selectedCategory === 'ALL' || t.category === selectedCategory;
      
      return matchesSearch && matchesCategory;
    });
  }, [tools, searchQuery, selectedCategory]);

  const loadInitial = async () => {
    try {
      const me = await authApi.me();
      setUser(me.user);
      setRoute('DASHBOARD');
    } catch {
      setRoute('LOGIN');
    }
    
    const [catList, toolList] = await Promise.all([categoryApi.list(), toolApi.list()]);
    
    // 获取每个工具的收藏状态
    const toolsWithFavorites = await Promise.all(
      toolList.map(async (tool) => {
        try {
          const { isFavorite } = await favoriteApi.check(tool.id);
          return { ...tool, isFavorite };
        } catch (error) {
          console.error(`获取工具 ${tool.id} 的收藏状态失败:`, error);
          return { ...tool, isFavorite: false };
        }
      })
    );
    
    setCategories(catList);
    setTools(toolsWithFavorites);
  };

  useEffect(() => {
    loadInitial();
  }, []);

  useEffect(() => {
    if (!selectedToolId) return;
    feedbackApi
      .list(selectedToolId)
      .then((list) => setToolFeedbacks(list))
      .catch(() => setToolFeedbacks([]));
  }, [selectedToolId]);

  useEffect(() => {
    if (route === 'USER_MANAGE' && hasWriteAccess) {
      usersApi.list().then(setAllUsers).catch(() => setAllUsers([]));
    }
    if (route === 'FEEDBACK_MANAGE' && hasWriteAccess) {
      feedbackApi.list().then(setAllFeedbacks).catch(() => setAllFeedbacks([]));
    }
    if (route === 'CATEGORY_MANAGE' && hasWriteAccess) {
      categoryApi.list().then(setCategories);
    }
    if (route === 'DASHBOARD') {
      // 加载工具并获取收藏状态
      Promise.all([categoryApi.list(), toolApi.list()]).then(([catList, toolList]) => {
        setCategories(catList);
        
        // 获取每个工具的收藏状态
        Promise.all(
          toolList.map(async (tool) => {
            try {
              const { isFavorite } = await favoriteApi.check(tool.id);
              return { ...tool, isFavorite };
            } catch (error) {
              console.error(`获取工具 ${tool.id} 的收藏状态失败:`, error);
              return { ...tool, isFavorite: false };
            }
          })
        ).then(toolsWithFavorites => setTools(toolsWithFavorites));
      });
    }
  }, [route, hasWriteAccess]);

  const handleLogin = async (email: string, password: string) => {
    const res = await authApi.login(email, password);
    session.setToken(res.token);
    setUser(res.user);
      setRoute('DASHBOARD');
  };

  const handleRegister = async (payload: { email: string; password: string; realName: string; department: string }) => {
    const res = await authApi.register(payload);
    session.setToken(res.token);
    setUser(res.user);
    setRoute('DASHBOARD');
  };

  const handleLogout = () => {
    authApi.logout();
    setUser(null);
    setRoute('LOGIN');
    setSelectedToolId(null);
  };

  const handleChangeRole = async (targetUserId: string, newRole: UserRole) => {
    if (!hasRootAccess || targetUserId === user?.id) {
      alert('权限不足或不可修改自身角色');
      return;
    }
    await usersApi.updateRole(targetUserId, newRole);
    const next = await usersApi.list();
    setAllUsers(next);
  };

  const handleUpdateUser = async (userData: Partial<User>) => {
    if (!user) {
      throw new Error('用户未登录');
    }
    
    const updatedUser = await usersApi.update(user.id, userData);
    setUser(updatedUser);
    return updatedUser;
  };

  const handleToggleFavorite = async (toolId: string, isFavorite: boolean) => {
    try {
      if (isFavorite) {
        await favoriteApi.remove(toolId);
      } else {
        await favoriteApi.add(toolId);
      }
      
      // 更新工具列表中的收藏状态
      setTools(prevTools => {
        return prevTools.map(tool => {
          if (tool.id === toolId) {
            return { ...tool, isFavorite: !isFavorite };
          }
          return tool;
        });
      });
    } catch (error) {
      console.error('切换收藏状态失败:', error);
      alert('切换收藏状态失败，请重试');
    }
  };

  const handleDeleteTools = async (toolIds: string[]) => {
    try {
      // 批量删除工具
      for (const toolId of toolIds) {
        await toolApi.delete(toolId);
      }
      
      // 更新工具列表，移除已删除的工具
      setTools(prevTools => {
        return prevTools.filter(tool => !toolIds.includes(tool.id));
      });
    } catch (error) {
      console.error('删除工具失败:', error);
      alert('删除工具失败，请重试');
    }
  };

  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) return;
    await categoryApi.create(newCategoryName.trim());
    const next = await categoryApi.list();
    setCategories(next);
    setNewCategoryName('');
  };

  const handleDeleteCategory = async (catName: string) => {
    const used = tools.some((t) => t.category === catName);
    if (used) {
      alert(`无法删除分类 "${catName}"，因为它已被使用。`);
      return;
    }
    await categoryApi.remove(catName);
    setCategories(await categoryApi.list());
  };

  const handleSaveTool = async ({
    tool,
    version,
    isUpdate,
    toolFile,
    manualFile,
  }: {
    tool: Partial<Tool>;
    version: Omit<ToolVersion, 'id' | 'createdAt'>;
    isUpdate: boolean;
    toolFile?: File | null;
    manualFile?: File | null;
  }) => {
    if (!hasWriteAccess) {
      alert('权限不足：只有管理员可以执行此操作。');
       return;
    }
    try {
      if (!toolFile && !isUpdate) {
        alert('请上传程序文件');
        return;
      }
      if (!toolFile && isUpdate) {
        alert('发布新版本需要上传程序文件');
        return;
      }
      let fileUrl = version.fileUrl;
      let manualUrl = version.manualUrl;

      if (toolFile) {
        const res = await fileApi.uploadFile(toolFile);
        fileUrl = `/files/${res.filename}`;
      }
      if (manualFile) {
        const res = await fileApi.uploadFile(manualFile);
        manualUrl = `/files/${res.filename}`;
      }

      if (isUpdate && editingTool) {
        await toolApi.addVersion(editingTool.id, {
          version: version.version,
          changelog: version.changelog,
          fileUrl,
          manualUrl,
          size: version.size,
        });
      } else {
        await toolApi.create({
          name: tool.name!,
          description: tool.description!,
          category: tool.category!,
          icon: tool.icon,
          version: {
            version: version.version,
            changelog: version.changelog,
            fileUrl,
            manualUrl,
            size: version.size,
          },
        });
      }
      const fresh = await toolApi.list();
      setTools(fresh);
      setIsModalOpen(false);
      setEditingTool(undefined);
    } catch (err: any) {
      alert(err?.message || '保存失败');
    }
  };

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedToolId) return;
    await feedbackApi.create({ toolId: selectedToolId, rating: feedbackRating, content: feedbackContent });
    const list = await feedbackApi.list(selectedToolId);
    setToolFeedbacks(list);
    setFeedbackContent('');
    setFeedbackRating(5);
  };

  const handleViewManual = (url: string, title: string) => {
    if (user && selectedToolId) {
      const tool = tools.find((t) => t.id === selectedToolId);
      if (tool) {
        logApi.add({ toolId: tool.id, toolName: tool.name, version: title.split('-v')[1]?.split('-')[0] || 'Unknown', type: '说明书' });
      }
    }
    setManualViewer({ isOpen: true, title, url });
  };

  const handleManualDownload = async (url: string, title: string) => {
    if (user && selectedToolId) {
      const tool = tools.find((t) => t.id === selectedToolId);
      if (tool) {
        const versionStr = title.split('-v')[1]?.split('-')[0] || 'Unknown';
        await logApi.add({ toolId: tool.id, toolName: tool.name, version: versionStr, type: '说明书' });
      }
    }
    
    // 使用完整的后端URL
    const apiBase = import.meta.env.VITE_API_BASE || 'http://localhost:4000';
    const fullUrl = url.startsWith('http') ? url : `${apiBase}${url}`;
    
    // 从title中提取原始文件名，移除可能的后缀
    const originalFilename = title.replace(/\s*在线预览模式\s*$/, '') || '说明书';
    
    // 创建一个临时的a标签，使用download属性指定文件名
    const a = document.createElement('a');
    a.href = fullUrl;
    // 直接使用提取的originalFilename作为下载文件名
    a.download = originalFilename;
    // 设置target为_blank，确保通过浏览器下载通道
    a.target = '_blank';
    
    // 触发点击事件
    document.body.appendChild(a);
    a.click();
    
    // 清理
    setTimeout(() => {
      document.body.removeChild(a);
    }, 100);
  };

  const handleDownload = async (fileUrl: string, fileName: string, fileType: '软件' | '说明书', versionStr: string) => {
    if (user && selectedToolId) {
      const tool = tools.find((t) => t.id === selectedToolId);
      if (tool) {
        await logApi.add({ toolId: tool.id, toolName: tool.name, version: versionStr, type: fileType });
      }
    }
    
    // 使用完整的后端URL
    const apiBase = import.meta.env.VITE_API_BASE || 'http://localhost:4000';
    const fullUrl = fileUrl.startsWith('http') ? fileUrl : `${apiBase}${fileUrl}`;
    
    // 创建一个临时的a标签，使用download属性指定文件名
    const a = document.createElement('a');
    a.href = fullUrl;
    // 直接使用传入的fileName作为下载文件名
    a.download = fileName;
    // 设置target为_blank，确保通过浏览器下载通道
    a.target = '_blank';
    
    // 触发点击事件
    document.body.appendChild(a);
    a.click();
    
    // 清理
    setTimeout(() => {
      document.body.removeChild(a);
    }, 100);
  };

  const renderAddModal = (
    <AddToolModal
      isOpen={isModalOpen}
      onClose={() => setIsModalOpen(false)}
      onSave={handleSaveTool}
      existingTool={editingTool}
      categories={categories}
    />
  );

  if (route === 'LOGIN' || route === 'REGISTER') {
     return (
      <AuthPage
        mode={route}
        onLogin={(email, password) => handleLogin(email, password)}
        onRegister={(payload) => handleRegister(payload)}
        switchMode={(m) => setRoute(m)}
      />
    );
  }

  if (route === 'CATEGORY_MANAGE' && hasWriteAccess) {
    return (
      <Layout user={user} onLogout={handleLogout} title="分类管理" currentRoute={route} onNavigate={setRoute}>
        <CategoryManagePage
          categories={categories}
          newCategoryName={newCategoryName}
          setNewCategoryName={setNewCategoryName}
          onAdd={handleAddCategory}
          onDelete={handleDeleteCategory}
        />
      </Layout>
    );
  }

  if (route === 'USER_MANAGE' && hasWriteAccess) {
    return (
      <Layout user={user} onLogout={handleLogout} title="用户管理" currentRoute={route} onNavigate={setRoute}>
        <UserManagePage
          users={allUsers}
          selectedUserLogs={selectedUserLogs}
          hasRootAccess={hasRootAccess}
          currentUserId={user?.id}
          onChangeRole={handleChangeRole}
          onSelectLogs={async (u) => {
            if (!u) return setSelectedUserLogs(null);
            const logs = await logApi.list(u.id);
            setSelectedUserLogs({ user: u, logs });
          }}
        />
      </Layout>
    );
  }

  if (route === 'FEEDBACK_MANAGE' && hasWriteAccess) {
     return (
        <Layout user={user} onLogout={handleLogout} title="反馈中心" currentRoute={route} onNavigate={setRoute}>
        <FeedbackManagePage tools={tools} feedbacks={allFeedbacks} />
      </Layout>
    );
  }

  if (route === 'USER_PROFILE') {
    return (
      <Layout user={user} onLogout={handleLogout} title="用户信息修改" currentRoute={route} onNavigate={setRoute}>
        <UserProfilePage 
          user={user!}
          onUpdate={handleUpdateUser}
          onBack={() => setRoute('DASHBOARD')}
        />
      </Layout>
    );
  }

  if (selectedToolId && selectedTool) {
    return (
      <Layout
        user={user}
        onLogout={handleLogout}
        title="工具详情"
        currentRoute={route}
        onNavigate={(r) => {
          setSelectedToolId(null);
          setRoute(r);
        }}
      >
        <ToolDetailPage
          tool={selectedTool}
          hasWriteAccess={hasWriteAccess}
          feedbacks={toolFeedbacks}
          feedbackRating={feedbackRating}
          feedbackContent={feedbackContent}
          onSetFeedbackRating={setFeedbackRating}
          onSetFeedbackContent={setFeedbackContent}
          onSubmitFeedback={handleSubmitFeedback}
          onBack={() => setSelectedToolId(null)}
          onAddVersion={() => {
            setEditingTool(selectedTool);
            setIsModalOpen(true);
          }}
          onViewManual={handleViewManual}
          onDownload={handleDownload}
          onManualDownload={handleManualDownload}
          isModalOpen={isModalOpen}
          manualViewer={manualViewer}
          closeManual={() => setManualViewer({ ...manualViewer, isOpen: false })}
          renderAddModal={renderAddModal}
        />
      </Layout>
    );
  }

  return (
    <Layout user={user} onLogout={handleLogout} title="仪表盘" currentRoute={route} onNavigate={setRoute}>
      <DashboardPage
        tools={tools}
        filteredTools={filteredTools}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        selectedCategory={selectedCategory}
        setSelectedCategory={setSelectedCategory}
        categories={categories}
        hasWriteAccess={hasWriteAccess}
        onSelectTool={(t) => {
          setSelectedToolId(t.id);
          setRoute('TOOL_DETAIL');
        }}
        onNewTool={() => {
          setEditingTool(undefined);
          setIsModalOpen(true);
        }}
        onToggleFavorite={handleToggleFavorite}
        onDeleteTools={handleDeleteTools}
      />
      {renderAddModal}
      <ManualModal isOpen={manualViewer.isOpen} onClose={() => setManualViewer({ ...manualViewer, isOpen: false })} title={manualViewer.title} url={manualViewer.url} onDownload={handleManualDownload} />
    </Layout>
  );
}
