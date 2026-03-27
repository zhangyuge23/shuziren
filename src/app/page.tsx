'use client';

import { useState, useEffect } from 'react';
import { TaskList } from '@/components/TaskList';
import { TaskEditModal } from '@/components/TaskEditModal';
import { Task, TaskCreateRequest, TaskUpdateRequest } from '@/types';
import { useTaskManager } from '@/hooks/useTaskManager';
import { Video, Layers, PlayCircle, CheckCircle, AlertCircle, Plus, Calendar, User } from 'lucide-react';

export default function Home() {
  const {
    tasks,
    isLoading,
    error,
    createTask,
    updateTask,
    deleteTask,
    retryTask,
    refetch,
  } = useTaskManager();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | undefined>(undefined);

  useEffect(() => {
    const interval = setInterval(() => {
      refetch();
    }, 3000);

    return () => clearInterval(interval);
  }, [refetch]);

  const handleCreateTask = () => {
    setSelectedTask(undefined);
    setIsModalOpen(true);
  };

  const handleTaskClick = (task: Task) => {
    setSelectedTask(task);
    setIsModalOpen(true);
  };

  const handleTaskDelete = async (taskId: string) => {
    await deleteTask(taskId);
  };

  const handleTaskRetry = async (taskId: string) => {
    await retryTask(taskId);
  };

  const handleModalSave = async (request: TaskCreateRequest | TaskUpdateRequest) => {
    if ('id' in request) {
      await updateTask(request);
    } else {
      await createTask(request);
    }
    setIsModalOpen(false);
    setSelectedTask(undefined);
  };

  const totalTasks = tasks.length;
  const processingTasks = tasks.filter(t => ['uploading', 'processing', 'cloning', 'generating'].includes(t.status));
  const completedTasks = tasks.filter(t => t.status === 'completed');
  const failedTasks = tasks.filter(t => t.status === 'failed');

  return (
    <div className="min-h-screen bg-slate-50">
      {/* 侧边导航 */}
      <aside className="fixed inset-y-0 left-0 w-64 bg-slate-900 text-white z-50">
        <div className="flex items-center gap-3 px-6 py-8">
          <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
            <Video className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight">
            可孚ai数字人 <span className="text-[10px] font-normal opacity-50">v0.01</span>
          </span>
        </div>
        <nav className="px-4 space-y-2">
          <a className="flex items-center gap-3 px-4 py-3 rounded-xl bg-blue-600 text-white shadow-lg shadow-blue-900/20 transition-all cursor-pointer">
            <Layers className="w-5 h-5" />
            <span>任务管理</span>
          </a>
        </nav>
        <div className="absolute bottom-8 left-0 w-full px-6">
          <div className="p-4 rounded-2xl bg-slate-800/50 border border-slate-700">
            <p className="text-xs text-slate-400 mb-2">算力余额</p>
            <div className="flex justify-between items-end">
              <span className="text-xl font-bold">1,280 <span className="text-[10px] font-normal opacity-50">点</span></span>
              <button className="text-[10px] bg-blue-500/20 text-blue-400 px-2 py-1 rounded cursor-pointer">充值</button>
            </div>
          </div>
        </div>
      </aside>

      {/* 主内容区 */}
      <main className="ml-64 min-h-screen">
        {/* 顶部通栏 */}
        <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-slate-200 px-8 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2 text-slate-500">
            <span>控制台</span>
            <span>›</span>
            <span className="text-slate-900 font-medium">任务列表</span>
          </div>
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <Calendar className="w-4 h-4" />
              <span>{new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' }).replace(/\//g, '年').replace(/(\d+)年(\d+)月(\d+)日/, '$1年$2月$3日')}</span>
            </div>
            <div className="flex items-center gap-3 pl-6 border-l border-slate-200">
              <div className="text-right">
                <p className="text-sm font-semibold">演示用户</p>
                <p className="text-[10px] text-slate-400 uppercase tracking-widest">Premium Plan</p>
              </div>
              <div className="w-10 h-10 rounded-full border-2 border-white ring-1 ring-slate-200 bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white">
                <User className="w-5 h-5" />
              </div>
            </div>
          </div>
        </header>

        <div className="p-8 max-w-7xl mx-auto">
          {/* 统计面板 */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
              <div className="flex justify-between items-start mb-4">
                <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                  <Layers className="w-5 h-5" />
                </div>
              </div>
              <p className="text-slate-500 text-sm">总任务数</p>
              <h3 className="text-2xl font-bold mt-1">{totalTasks}</h3>
            </div>
            <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
              <div className="flex justify-between items-start mb-4">
                <div className="p-2 bg-amber-50 text-amber-600 rounded-lg">
                  <PlayCircle className="w-5 h-5" />
                </div>
              </div>
              <p className="text-slate-500 text-sm">处理中</p>
              <h3 className="text-2xl font-bold mt-1">
                {processingTasks.length}
                <span className="text-sm font-normal text-slate-400 italic ml-1">渲染队列中</span>
              </h3>
            </div>
            <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
              <div className="flex justify-between items-start mb-4">
                <div className="p-2 bg-green-50 text-green-600 rounded-lg">
                  <CheckCircle className="w-5 h-5" />
                </div>
              </div>
              <p className="text-slate-500 text-sm">已完成</p>
              <h3 className="text-2xl font-bold mt-1">{completedTasks.length}</h3>
            </div>
            <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
              <div className="flex justify-between items-start mb-4">
                <div className="p-2 bg-rose-50 text-rose-600 rounded-lg">
                  <AlertCircle className="w-5 h-5" />
                </div>
              </div>
              <p className="text-slate-500 text-sm">失败任务</p>
              <h3 className="text-2xl font-bold mt-1">{failedTasks.length}</h3>
            </div>
          </div>

          {/* 操作标题栏 */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">任务管理</h2>
              <p className="text-slate-500 text-sm">管理并跟踪您的数字人生成进度</p>
            </div>
            <button
              onClick={handleCreateTask}
              className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-semibold shadow-lg shadow-blue-600/20 transition-all transform active:scale-95"
            >
              <Plus className="w-5 h-5" />
              <span>新建生成任务</span>
            </button>
          </div>

          {error && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-red-600">{error}</p>
            </div>
          )}

          <TaskList
            tasks={tasks}
            onTaskClick={handleTaskClick}
            onTaskDelete={handleTaskDelete}
            onTaskRetry={handleTaskRetry}
            onCreateTask={handleCreateTask}
          />
        </div>
      </main>

      <TaskEditModal
        task={selectedTask}
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedTask(undefined);
        }}
        onSave={handleModalSave}
      />
    </div>
  );
}
