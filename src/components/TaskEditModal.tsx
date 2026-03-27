'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Task, TaskUpdateRequest } from '@/types';
import { Upload, Save, X, Wand2, User, Video } from 'lucide-react';

interface TaskEditModalProps {
  task?: Task;
  isOpen: boolean;
  onClose: () => void;
  onSave: (request: any) => void;
}

interface TaskCreateRequest {
  name: string;
  text: string;
  videoFile?: File;
  videoUrl?: string;
}

export const TaskEditModal: React.FC<TaskEditModalProps> = ({
  task,
  isOpen,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [text, setText] = useState('');
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState<string>('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [existingVideoUrl, setExistingVideoUrl] = useState<string>('');
  const [thumbnailUrl, setThumbnailUrl] = useState<string>('');
  const [videoDuration, setVideoDuration] = useState<number>(0);
  const [videoSize, setVideoSize] = useState<number>(0);
  const [estimatedTime, setEstimatedTime] = useState<number>(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (task) {
      setName(task.name);
      setText(task.text);
      setExistingVideoUrl(task.videoUrl || '');
      setVideoPreview(task.videoUrl ? `/api/proxy?url=${task.videoUrl}` : '');
      setThumbnailUrl(task.thumbnailUrl || '');
      setVideoDuration(task.videoDuration || 0);
      setVideoSize(task.videoSize || 0);
    } else {
      setName('');
      setText('');
      setVideoFile(null);
      setVideoPreview('');
      setExistingVideoUrl('');
      setThumbnailUrl('');
      setVideoDuration(0);
      setVideoSize(0);
    }
  }, [task, isOpen]);

  // 监听文本和视频时长变化，重新计算预估时间
  useEffect(() => {
    if (videoDuration > 0 && text.length > 0) {
      // 估算音频时长：文本字数 × 0.5秒（平均语速约2字/秒）
      const textLength = text.length;
      const estimatedAudioDuration = textLength * 0.5;
      
      // 预估生成时间：音频时长 × 8
      const estimated = Math.floor(estimatedAudioDuration * 8);
      setEstimatedTime(estimated);
    }
  }, [text, videoDuration]);

  const handleVideoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('video/')) {
        alert('请选择视频文件');
        return;
      }
      
      if (file.size > 100 * 1024 * 1024) {
        alert('视频文件大小不能超过100MB');
        return;
      }

      const video = document.createElement('video');
      video.preload = 'metadata';
      video.muted = true;
      
      video.onloadedmetadata = async () => {
        if (video.duration < 10) {
          URL.revokeObjectURL(video.src);
          alert(`视频时长太短！需要至少10秒，当前仅${video.duration.toFixed(1)}秒`);
          return;
        }
        
        // 保存视频时长和文件大小
        setVideoDuration(video.duration);
        setVideoSize(file.size);
        
        // 提取第一帧作为缩略图
        video.currentTime = 0.1; // 跳到0.1秒
      };
      
      video.onseeked = async () => {
        URL.revokeObjectURL(video.src);
        
        // 使用canvas截取第一帧
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          
          // 转换为base64
          const thumbnailDataUrl = canvas.toDataURL('image/jpeg', 0.8);
          setThumbnailUrl(thumbnailDataUrl);
        }
        
        setVideoFile(file);
        setExistingVideoUrl('');
        setVideoPreview(URL.createObjectURL(file));
      };
      
      video.src = URL.createObjectURL(file);
    }
  };

  const handleSave = async () => {
    if (!name.trim()) {
      alert('请输入任务名称');
      return;
    }

    if (!text.trim()) {
      alert('请输入要说的文本');
      return;
    }

    if (!videoFile && !existingVideoUrl && !task?.videoUrl) {
      alert('请上传视频');
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);

    try {
      let finalVideoUrl = existingVideoUrl || task?.videoUrl;

      if (videoFile) {
        const formData = new FormData();
        formData.append('file', videoFile);

        const response = await fetch('/api/backend/upload', {
          method: 'POST',
          body: formData,
        });

        if (!response.ok) {
          throw new Error('文件上传失败');
        }

        const result = await response.json();
        finalVideoUrl = result.videoUrl;
        
        // 如果有base64缩略图，上传到OSS
        if (thumbnailUrl && thumbnailUrl.startsWith('data:')) {
          try {
            const thumbnailResponse = await fetch('/api/backend/upload-thumbnail', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ thumbnail: thumbnailUrl }),
            });
            
            if (thumbnailResponse.ok) {
              const thumbnailResult = await thumbnailResponse.json();
              setThumbnailUrl(thumbnailResult.thumbnailUrl);
            }
          } catch (err) {
            console.error('缩略图上传失败:', err);
          }
        }
        
        alert('✅ 视频上传成功！');
      }

      const request = {
        name: name.trim(),
        text: text.trim(),
        videoUrl: finalVideoUrl || undefined,
        thumbnailUrl: thumbnailUrl || undefined,
        videoDuration: videoDuration || undefined,
        videoSize: videoSize || undefined,
        estimatedTime: estimatedTime || undefined,
      };

      if (task) {
        (request as any).id = task.id;
      }

      onSave(request);
      onClose();
    } catch (error) {
      console.error('保存失败:', error);
      alert(`保存失败: ${error instanceof Error ? error.message : '未知错误'}`);
    } finally {
      setIsUploading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="w-full max-w-4xl bg-white rounded-[2rem] shadow-2xl overflow-hidden flex flex-col md:flex-row relative">
        {/* 关闭按钮 */}
        <button
          onClick={onClose}
          className="absolute top-6 right-6 z-50 w-10 h-10 flex items-center justify-center bg-slate-100 hover:bg-rose-50 text-slate-400 hover:text-rose-500 rounded-full transition-all"
        >
          <X className="w-6 h-6" />
        </button>

        {/* 左侧引导 */}
        <div className="hidden md:flex md:w-1/3 bg-slate-900 p-10 flex-col justify-between text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/10 rounded-full -mr-32 -mt-32 blur-3xl"></div>
          <div className="relative z-10">
            <div className="w-12 h-12 bg-blue-500 rounded-xl flex items-center justify-center mb-8">
              <Wand2 className="w-6 h-6" />
            </div>
            <h2 className="text-3xl font-bold mb-4 tracking-tight">
              开启您的<br />数字人创作
            </h2>
            <p className="text-slate-400 text-sm leading-relaxed">
              仅需上传视频与输入文本，我们的 AI 引擎将为您实时克隆表情与语音，生成自然流畅的互动视频。
            </p>
          </div>
          
          <div className="space-y-6 relative z-10">
            <div className="flex items-center gap-4 group">
              <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center group-hover:bg-blue-400 transition-all">1</div>
              <span className="text-sm font-medium text-slate-300">命名任务与上传</span>
            </div>
            <div className="flex items-center gap-4 group">
              <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-slate-500">2</div>
              <span className="text-sm font-medium text-slate-500">编排文案内容</span>
            </div>
            <div className="flex items-center gap-4 group">
              <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-slate-500">3</div>
              <span className="text-sm font-medium text-slate-500">等待云端渲染</span>
            </div>
          </div>
          
          <div className="text-[10px] text-slate-500 uppercase tracking-widest mt-8">
            Powered by AI Studio Pro
          </div>
        </div>

        {/* 右侧表单 */}
        <div className="flex-1 p-8 md:p-12 overflow-y-auto max-h-[90vh]">
          <header className="mb-8">
            <h1 className="text-2xl font-bold text-slate-900">
              {task ? '编辑任务' : '新建生成任务'}
            </h1>
            <p className="text-slate-500 text-sm mt-1">
              请填写以下信息以启动您的数字人制作流程
            </p>
          </header>

          <div className="space-y-8">
            {/* 任务名称 */}
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-700 flex items-center gap-2">
                任务名称
                <span className="text-slate-400">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="例如：2026年Q1电商推广视频"
                className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl text-slate-900 placeholder:text-slate-400 transition-all focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
              />
            </div>

            {/* 上传区域 */}
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-700">
                上传视频源文件 <span className="text-slate-400">*</span>
              </label>
              <div 
                className="relative group cursor-pointer"
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="video/*"
                  onChange={handleVideoSelect}
                  className="hidden"
                />
                <div className="border-2 border-dashed border-slate-200 group-hover:border-blue-400 group-hover:bg-blue-50/50 rounded-2xl p-6 flex flex-col items-center justify-center transition-all bg-slate-50/50 text-center">
                  {videoPreview || existingVideoUrl ? (
                    <div className="space-y-3 w-full">
                      <div className="w-full aspect-video bg-black rounded-xl overflow-hidden">
                        <video
                          src={videoPreview || (existingVideoUrl ? `/api/proxy?url=${existingVideoUrl}` : '')}
                          controls
                          className="w-full h-full"
                        />
                      </div>
                      <div className="flex items-center justify-center gap-4">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            fileInputRef.current?.click();
                          }}
                          className="text-sm text-blue-600 hover:text-blue-700 font-bold"
                        >
                          重新上传
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setVideoFile(null);
                            setVideoPreview('');
                            if (!task) {
                              setExistingVideoUrl('');
                            }
                          }}
                          className="text-sm text-red-500 hover:text-red-600"
                        >
                          移除视频
                        </button>
                      </div>
                      {existingVideoUrl && !videoFile && (
                        <p className="text-xs text-slate-500">使用已有视频</p>
                      )}
                    </div>
                  ) : (
                    <>
                      <div className="w-16 h-16 bg-white shadow-sm rounded-2xl flex items-center justify-center mb-4 text-blue-500 group-hover:-translate-y-1 transition-transform">
                        <Upload className="w-8 h-8" />
                      </div>
                      <h4 className="text-slate-900 font-bold">点击或拖拽上传视频文件</h4>
                      <p className="text-slate-400 text-xs mt-2 max-w-xs mx-auto">
                        支持 MP4, AVI, MOV 格式<br />建议最大 100MB，不小于10秒的视频。
                      </p>
                      <div className="mt-6 flex items-center gap-3">
                        <div className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-600 shadow-sm group-hover:border-blue-200">
                          选择本地文件
                        </div>
                        <span className="text-xs text-slate-300">未选择任何文件</span>
                      </div>
                    </>
                  )}
                </div>
              </div>
              {isUploading && (
                <div className="mt-2">
                  <div className="flex items-center justify-between text-sm text-slate-600 mb-1">
                    <span>上传中...</span>
                    <span>{Math.round(uploadProgress)}%</span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full transition-all"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* 要说的话 */}
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-700">
                要说的话 (Script) <span className="text-slate-400">*</span>
              </label>
              <div className="relative">
                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="请输入你想要数字人说的话..."
                  rows={5}
                  className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl text-slate-900 placeholder:text-slate-400 transition-all focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 resize-none"
                />
                <div className="absolute bottom-4 right-4 text-[10px] font-bold text-slate-400 bg-white/80 px-2 py-1 rounded-md">
                  字数: <span className="text-blue-500">{text.length}</span> / 1000
                </div>
              </div>
            </div>

            {/* 底部按钮 */}
            <div className="pt-6 flex items-center justify-end gap-4 border-t border-slate-100">
              <button
                onClick={onClose}
                className="px-8 py-4 text-slate-500 font-bold hover:text-slate-900 transition-colors"
                disabled={isUploading}
              >
                取消
              </button>
              <button
                onClick={handleSave}
                disabled={isUploading}
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-10 py-4 rounded-2xl font-bold shadow-xl shadow-blue-600/30 transition-all transform hover:scale-[1.02] active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Save className="w-5 h-5" />
                {isUploading ? '保存中...' : '保存并开始渲染'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
