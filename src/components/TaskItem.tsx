'use client';

import React from 'react';
import { Task } from '@/types';
import { 
  Video, 
  Play, 
  Pause, 
  Trash2, 
  RotateCcw, 
  CheckCircle2, 
  AlertCircle,
  Loader2,
  Clock,
  Download,
  MoreHorizontal,
} from 'lucide-react';
import { clsx } from 'clsx';

interface TaskItemProps {
  task: Task;
  onClick: () => void;
  onDelete: () => void;
  onRetry: () => void;
}

const statusConfig = {
  pending: {
    icon: Clock,
    color: 'bg-yellow-50 text-yellow-600',
    labelColor: 'bg-yellow-50 text-yellow-600',
    label: '待处理',
  },
  uploading: {
    icon: Loader2,
    color: 'bg-blue-50 text-blue-600',
    labelColor: 'bg-blue-50 text-blue-600',
    label: '上传中',
    animate: true,
  },
  processing: {
    icon: Loader2,
    color: 'bg-blue-50 text-blue-600',
    labelColor: 'bg-blue-50 text-blue-600',
    label: '处理中',
    animate: true,
  },
  cloning: {
    icon: Loader2,
    color: 'bg-purple-50 text-purple-600',
    labelColor: 'bg-purple-50 text-purple-600',
    label: '克隆中',
    animate: true,
  },
  generating: {
    icon: Loader2,
    color: 'bg-indigo-50 text-indigo-600',
    labelColor: 'bg-indigo-50 text-indigo-600',
    label: '生成中',
    animate: true,
  },
  completed: {
    icon: CheckCircle2,
    color: 'bg-green-50 text-green-600',
    labelColor: 'bg-green-50 text-green-600',
    label: '已完成',
  },
  failed: {
    icon: AlertCircle,
    color: 'bg-rose-50 text-rose-600',
    labelColor: 'bg-rose-50 text-rose-600',
    label: '失败',
  },
};

export const TaskItem: React.FC<TaskItemProps> = ({
  task,
  onClick,
  onDelete,
  onRetry,
}) => {
  const config = statusConfig[task.status];
  const Icon = config.icon;

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('确定要删除这个任务吗？')) {
      onDelete();
    }
  };

  const handleRetry = (e: React.MouseEvent) => {
    e.stopPropagation();
    onRetry();
  };

  const handleDownload = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (task.generatedVideoUrl) {
      window.open(task.generatedVideoUrl, '_blank');
    }
  };

  return (
    <div
      onClick={onClick}
      className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm hover:border-slate-200 transition-all cursor-pointer group"
    >
      <div className="flex flex-col md:flex-row md:items-center gap-6">
        {/* 视频预览 - 根据视频比例自适应 */}
        <div className="relative w-full md:w-48 flex-shrink-0">
          {task.thumbnailUrl ? (
            <div className="relative aspect-video rounded-xl overflow-hidden bg-slate-100">
              <img 
                src={task.thumbnailUrl.startsWith('data:') ? task.thumbnailUrl : `/api/proxy?url=${encodeURIComponent(task.thumbnailUrl)}`}
                alt="视频预览"
                className="absolute inset-0 w-full h-full object-cover"
              />
              {task.status === 'completed' && task.generatedVideoUrl && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    window.open(task.generatedVideoUrl, '_blank');
                  }}
                  className="absolute inset-0 bg-black/30 flex items-center justify-center hover:bg-black/40 transition-all"
                >
                  <div className="w-16 h-16 bg-white/90 rounded-full flex items-center justify-center shadow-lg">
                    <Play className="w-8 h-8 text-slate-900 ml-1" />
                  </div>
                </button>
              )}
              {task.status === 'processing' && (
                <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                  <div className="w-16 h-16 bg-white/90 rounded-full flex items-center justify-center shadow-lg">
                    <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="aspect-video rounded-xl bg-slate-100 flex items-center justify-center">
              <Video className="w-12 h-12 text-slate-400" />
            </div>
          )}
        </div>

        {/* 任务信息 */}
        <div className="flex-grow min-w-0">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-3">
              <h4 className="font-bold text-lg truncate">{task.name}</h4>
              <span className={clsx(
                'px-2 py-0.5 text-[10px] font-bold rounded',
                config.labelColor
              )}>
                {config.label}
              </span>
            </div>
            <span className="text-xs text-slate-400 italic">
              创建于 {new Date(task.createdAt).toLocaleString('zh-CN')}
            </span>
          </div>

          <p className="text-sm text-slate-500 line-clamp-1 mb-4">
            {task.text || '暂无文本内容'}
          </p>

          {/* 进度条 */}
          {['processing', 'uploading', 'cloning', 'generating'].includes(task.status) && (
            <div className="flex items-center gap-4">
              <div className="flex-grow h-2 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-blue-500 rounded-full w-full relative">
                  <div className="absolute inset-0 bg-white/20 animate-pulse" />
                </div>
              </div>
              <span className="text-sm font-bold text-blue-600">{task.progress}%</span>
            </div>
          )}

          {/* 额外信息 */}
          {(task.status === 'completed' || task.videoDuration) && (
            <div className="space-y-2">
              {/* 基础信息 */}
              <div className="flex items-center gap-6 text-xs text-slate-400">
                {task.videoDuration && (
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    时长: {Math.floor(task.videoDuration / 3600).toString().padStart(2, '0')}:{Math.floor((task.videoDuration % 3600) / 60).toString().padStart(2, '0')}:{Math.floor(task.videoDuration % 60).toString().padStart(2, '0')}
                  </span>
                )}
                {task.videoSize && (
                  <span className="flex items-center gap-1">
                    <Video className="w-3 h-3" />
                    大小: {(task.videoSize / (1024 * 1024)).toFixed(1)}MB
                  </span>
                )}
                {task.estimatedTime && (
                    <span className="flex items-center gap-1 text-slate-400">
                      <Clock className="w-3 h-3" />
                      预计: {Math.floor(task.estimatedTime / 60)}分钟
                    </span>
                  )}
              </div>
              
              {/* 生成时间信息 */}
              {task.status === 'completed' && (
                <div className="flex items-center gap-6 text-xs">
                  {task.processingTime && (
                    <span className="flex items-center gap-1 text-green-600 font-bold">
                      <CheckCircle2 className="w-3 h-3" />
                      耗时: {Math.floor(task.processingTime / 3600).toString().padStart(2, '0')}:{Math.floor((task.processingTime % 3600) / 60).toString().padStart(2, '0')}:{Math.floor(task.processingTime % 60).toString().padStart(2, '0')}
                    </span>
                  )}
                </div>
              )}
            </div>
          )}

          {/* 错误信息 */}
          {task.error && (
            <div className="mt-2 p-2 bg-rose-50 rounded text-xs text-rose-600">
              {task.error}
            </div>
          )}
        </div>

        {/* 操作按钮 */}
        <div className="flex md:flex-col gap-2">
          {task.status === 'completed' && (
            <>
              {task.generatedVideoUrl && (
                <button
                  onClick={handleDownload}
                  className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition-all"
                >
                  <Download className="w-4 h-4" />
                  下载
                </button>
              )}
              <button className="p-2 hover:bg-slate-50 text-slate-400 hover:text-slate-900 rounded-lg transition-colors">
                <MoreHorizontal className="w-5 h-5" />
              </button>
            </>
          )}

          {task.status === 'failed' && (
            <button
              onClick={handleRetry}
              className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition-all"
            >
              <RotateCcw className="w-4 h-4" />
              重试
            </button>
          )}

          {['processing', 'uploading', 'cloning', 'generating'].includes(task.status) && (
            <button className="p-2 hover:bg-slate-50 text-slate-400 hover:text-rose-500 rounded-lg transition-colors">
              <Trash2 className="w-5 h-5" />
            </button>
          )}

          {task.status === 'pending' && (
            <>
              <button className="p-2 hover:bg-slate-50 text-slate-400 hover:text-slate-900 rounded-lg transition-colors">
                <MoreHorizontal className="w-5 h-5" />
              </button>
              <button
                onClick={handleDelete}
                className="p-2 hover:bg-rose-50 text-slate-400 hover:text-rose-500 rounded-lg transition-colors"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
