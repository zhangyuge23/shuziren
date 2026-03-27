export interface Task {
  id: string;
  name: string;
  status: TaskStatus;
  videoFile?: File;
  videoUrl?: string; // OSS上的视频URL
  thumbnailUrl?: string; // 视频第一帧缩略图
  originalAudioUrl?: string; // 分离出的人声音频URL
  clonedAudioUrl?: string; // 克隆后的音频URL
  generatedVideoUrl?: string; // 最终生成的视频URL
  text: string;
  videoDuration?: number; // 视频时长（秒）
  videoSize?: number; // 视频文件大小（字节）
  estimatedTime?: number; // 预估生成时间（秒）
  processingTime?: number; // 实际生成耗时（秒）
  createdAt: Date;
  updatedAt: Date;
  progress: number; // 0-100
  currentStep?: TaskStep;
  error?: string;
  retryCount?: number;
  settings?: TaskSettings;
}

export type TaskStatus = 
  | 'pending'      // 待处理
  | 'uploading'    // 上传中
  | 'processing'  // 处理中
  | 'cloning'     // 克隆中
  | 'generating'  // 生成中
  | 'completed'   // 完成
  | 'failed';     // 失败

export type TaskStep = 
  | 'video_upload'
  | 'audio_separation'
  | 'voice_clone'
  | 'tts_generation'
  | 'video_synthesis';

export interface TaskSettings {
  voiceClone?: boolean;
  ttsLanguage?: string;
  videoQuality?: 'low' | 'medium' | 'high';
}

export interface TaskCreateRequest {
  name: string;
  videoFile?: File;
  videoUrl?: string;
  text: string;
  videoDuration?: number;
  videoSize?: number;
  thumbnailUrl?: string;
  estimatedTime?: number;
  settings?: TaskSettings;
}

export interface TaskUpdateRequest {
  id: string;
  name?: string;
  text?: string;
  videoFile?: File;
  videoUrl?: string;
  videoDuration?: number;
  videoSize?: number;
  thumbnailUrl?: string;
  settings?: TaskSettings;
}

export interface TaskProgress {
  taskId: string;
  step: TaskStep;
  progress: number;
  message: string;
  timestamp: Date;
}

export interface OSSConfig {
  region: string;
  bucket: string;
  accessKeyId: string;
  accessKeySecret: string;
  endpoint: string;
}

export interface ProcessingResult {
  success: boolean;
  taskId: string;
  videoUrl?: string;
  error?: string;
  processingTime?: number;
}
