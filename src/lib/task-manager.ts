import { v4 as uuidv4 } from 'uuid';
import { Task, TaskCreateRequest, TaskUpdateRequest, TaskStatus, TaskStep } from '@/types';

class TaskManager {
  private tasks: Map<string, Task> = new Map();
  private processingQueue: string[] = [];
  private maxConcurrentTasks: number = 3;
  private activeTasks: Set<string> = new Set();

  createTask(request: TaskCreateRequest): Task {
    const task: Task = {
      id: uuidv4(),
      name: request.name || `任务 ${Date.now()}`,
      status: request.videoUrl ? 'pending' : 'uploading',
      videoFile: request.videoFile,
      videoUrl: request.videoUrl,
      text: request.text,
      createdAt: new Date(),
      updatedAt: new Date(),
      progress: 0,
      settings: request.settings,
    };

    this.tasks.set(task.id, task);
    
    if (request.videoUrl) {
      this.queueTask(task.id);
    }

    return task;
  }

  updateTask(request: TaskUpdateRequest): Task | null {
    const task = this.tasks.get(request.id);
    
    if (!task) {
      return null;
    }

    const updatedTask: Task = {
      ...task,
      name: request.name ?? task.name,
      text: request.text ?? task.text,
      videoFile: request.videoFile ?? task.videoFile,
      videoUrl: request.videoUrl ?? task.videoUrl,
      settings: request.settings ?? task.settings,
      updatedAt: new Date(),
    };

    this.tasks.set(task.id, updatedTask);

    if (request.videoFile && !request.videoUrl) {
      updatedTask.status = 'uploading';
      this.tasks.set(task.id, updatedTask);
    }

    return updatedTask;
  }

  deleteTask(taskId: string): boolean {
    const task = this.tasks.get(taskId);
    
    if (!task) {
      return false;
    }

    this.processingQueue = this.processingQueue.filter(id => id !== taskId);
    this.activeTasks.delete(taskId);
    this.tasks.delete(taskId);

    return true;
  }

  getTask(taskId: string): Task | undefined {
    return this.tasks.get(taskId);
  }

  getAllTasks(): Task[] {
    return Array.from(this.tasks.values()).sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
    );
  }

  queueTask(taskId: string): void {
    if (!this.processingQueue.includes(taskId)) {
      this.processingQueue.push(taskId);
      this.processNextTask();
    }
  }

  private processNextTask(): void {
    if (this.activeTasks.size >= this.maxConcurrentTasks) {
      return;
    }

    const taskId = this.processingQueue.shift();
    
    if (!taskId) {
      return;
    }

    const task = this.tasks.get(taskId);
    
    if (!task || task.status === 'completed' || task.status === 'failed') {
      return;
    }

    this.activeTasks.add(taskId);
    
    this.processTask(task)
      .then(() => {
        // Task completed successfully
      })
      .catch((error) => {
        console.error(`Task ${taskId} processing error:`, error);
        this.updateTaskStatus(taskId, 'failed', undefined, undefined,
          error instanceof Error ? error.message : '处理失败');
      })
      .finally(() => {
        this.activeTasks.delete(taskId);
        this.processNextTask();
      });
  }

  private async processTask(task: Task): Promise<void> {
    this.updateTaskStatus(task.id, 'processing', 'video_upload', 10);

    try {
      const videoResponse = await fetch('/api/backend/upload-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskId: task.id,
          videoUrl: task.videoUrl,
        }),
      });

      if (!videoResponse.ok) {
        throw new Error('视频上传失败');
      }

      this.updateTaskStatus(task.id, 'processing', 'audio_separation', 30);

      const separationResponse = await fetch('/api/backend/separate-audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskId: task.id,
          videoUrl: task.videoUrl,
        }),
      });

      if (!separationResponse.ok) {
        throw new Error('音频分离失败');
      }

      const separationResult = await separationResponse.json();
      
      this.updateTaskData(task.id, {
        originalAudioUrl: separationResult.audioUrl,
      });

      this.updateTaskStatus(task.id, 'processing', 'voice_clone', 50);

      const cloneResponse = await fetch('/api/backend/clone-voice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskId: task.id,
          audioUrl: separationResult.audioUrl,
          text: task.text,
        }),
      });

      if (!cloneResponse.ok) {
        throw new Error('音色克隆失败');
      }

      const cloneResult = await cloneResponse.json();
      
      this.updateTaskData(task.id, {
        clonedAudioUrl: cloneResult.audioUrl,
      });

      this.updateTaskStatus(task.id, 'processing', 'video_synthesis', 80);

      const synthesisResponse = await fetch('/api/backend/generate-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskId: task.id,
          videoUrl: task.videoUrl,
          audioUrl: cloneResult.audioUrl,
        }),
      });

      if (!synthesisResponse.ok) {
        throw new Error('视频生成失败');
      }

      const synthesisResult = await synthesisResponse.json();
      
      this.updateTaskData(task.id, {
        generatedVideoUrl: synthesisResult.videoUrl,
      });

      this.updateTaskStatus(task.id, 'completed', undefined, 100);

    } catch (error) {
      throw error;
    }
  }

  private updateTaskStatus(
    taskId: string,
    status: TaskStatus,
    step?: TaskStep,
    progress?: number,
    error?: string
  ): void {
    const task = this.tasks.get(taskId);
    
    if (!task) return;

    this.tasks.set(taskId, {
      ...task,
      status,
      currentStep: step ?? task.currentStep,
      progress: progress ?? task.progress,
      error,
      updatedAt: new Date(),
    });
  }

  private updateTaskData(taskId: string, updates: Partial<Task>): void {
    const task = this.tasks.get(taskId);
    
    if (!task) return;

    this.tasks.set(taskId, {
      ...task,
      ...updates,
      updatedAt: new Date(),
    });
  }

  retryTask(taskId: string): boolean {
    const task = this.tasks.get(taskId);
    
    if (!task || task.status !== 'failed') {
      return false;
    }

    const retryCount = (task.retryCount || 0) + 1;
    
    this.tasks.set(taskId, {
      ...task,
      status: 'pending',
      progress: 0,
      error: undefined,
      retryCount,
      updatedAt: new Date(),
    });

    this.queueTask(taskId);
    
    return true;
  }

  setMaxConcurrentTasks(max: number): void {
    this.maxConcurrentTasks = Math.max(1, Math.min(max, 10));
  }

  getActiveTasksCount(): number {
    return this.activeTasks.size;
  }

  getQueuedTasksCount(): number {
    return this.processingQueue.length;
  }
}

export const taskManager = new TaskManager();
