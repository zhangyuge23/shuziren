'use client';

import React from 'react';
import { Task } from '@/types';
import { TaskItem } from './TaskItem';
import { Plus, Layers } from 'lucide-react';

interface TaskListProps {
  tasks: Task[];
  onTaskClick: (task: Task) => void;
  onTaskDelete: (taskId: string) => void;
  onTaskRetry: (taskId: string) => void;
  onCreateTask: () => void;
}

export const TaskList: React.FC<TaskListProps> = ({
  tasks,
  onTaskClick,
  onTaskDelete,
  onTaskRetry,
  onCreateTask,
}) => {
  const pendingTasks = tasks.filter(t => t.status === 'pending');
  const processingTasks = tasks.filter(t => 
    ['uploading', 'processing', 'cloning', 'generating'].includes(t.status)
  );
  const completedTasks = tasks.filter(t => t.status === 'completed');
  const failedTasks = tasks.filter(t => t.status === 'failed');

  return (
    <div className="space-y-4">
      {tasks.length === 0 ? (
        <div className="py-12 flex flex-col items-center justify-center border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
          <Layers className="w-16 h-16 text-slate-300 mb-4" />
          <p className="text-slate-400 text-sm mb-4">暂无任务</p>
          <button
            onClick={onCreateTask}
            className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all shadow-lg shadow-blue-600/20"
          >
            <Plus className="w-5 h-5" />
            创建第一个任务
          </button>
        </div>
      ) : (
        <>
          {processingTasks.length > 0 && (
            <div>
              <div className="mb-4">
                <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                  <span className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
                  处理中 ({processingTasks.length})
                </h3>
              </div>
              <div className="space-y-4">
                {processingTasks.map(task => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    onClick={() => onTaskClick(task)}
                    onDelete={() => onTaskDelete(task.id)}
                    onRetry={() => onTaskRetry(task.id)}
                  />
                ))}
              </div>
            </div>
          )}

          {pendingTasks.length > 0 && (
            <div className={processingTasks.length > 0 ? 'mt-8' : ''}>
              {processingTasks.length === 0 && (
                <div className="mb-4">
                  <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                    <span className="w-2 h-2 bg-yellow-500 rounded-full" />
                    待处理 ({pendingTasks.length})
                  </h3>
                </div>
              )}
              <div className="space-y-4">
                {pendingTasks.map(task => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    onClick={() => onTaskClick(task)}
                    onDelete={() => onTaskDelete(task.id)}
                    onRetry={() => onTaskRetry(task.id)}
                  />
                ))}
              </div>
            </div>
          )}

          {failedTasks.length > 0 && (
            <div className={processingTasks.length > 0 || pendingTasks.length > 0 ? 'mt-8' : ''}>
              {(processingTasks.length > 0 || pendingTasks.length > 0) && (
                <div className="mb-4">
                  <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                    <span className="w-2 h-2 bg-rose-500 rounded-full" />
                    失败 ({failedTasks.length})
                  </h3>
                </div>
              )}
              <div className="space-y-4">
                {failedTasks.map(task => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    onClick={() => onTaskClick(task)}
                    onDelete={() => onTaskDelete(task.id)}
                    onRetry={() => onTaskRetry(task.id)}
                  />
                ))}
              </div>
            </div>
          )}

          {completedTasks.length > 0 && (
            <div className={processingTasks.length > 0 || pendingTasks.length > 0 || failedTasks.length > 0 ? 'mt-8' : ''}>
              {(processingTasks.length > 0 || pendingTasks.length > 0 || failedTasks.length > 0) && (
                <div className="mb-4">
                  <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                    <span className="w-2 h-2 bg-green-500 rounded-full" />
                    已完成 ({completedTasks.length})
                  </h3>
                </div>
              )}
              <div className="space-y-4">
                {completedTasks.map(task => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    onClick={() => onTaskClick(task)}
                    onDelete={() => onTaskDelete(task.id)}
                    onRetry={() => onTaskRetry(task.id)}
                  />
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
