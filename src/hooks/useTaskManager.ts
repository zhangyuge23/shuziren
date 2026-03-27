import { useState, useEffect, useCallback } from 'react';
import { Task, TaskCreateRequest, TaskUpdateRequest } from '@/types';

export const useTaskManager = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchTasks = useCallback(async () => {
    try {
      const response = await fetch('/api/backend/tasks');
      if (response.ok) {
        const data = await response.json();
        setTasks(data.tasks || []);
      }
    } catch (err) {
      console.error('Failed to fetch tasks:', err);
    }
  }, []);

  const createTask = useCallback(async (request: TaskCreateRequest): Promise<Task | null> => {
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/backend/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        throw new Error('创建任务失败');
      }

      const data = await response.json();
      await fetchTasks();
      return data.task;
    } catch (err) {
      setError(err instanceof Error ? err.message : '未知错误');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [fetchTasks]);

  const updateTask = useCallback(async (request: TaskUpdateRequest): Promise<Task | null> => {
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`/api/backend/tasks/${request.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        throw new Error('更新任务失败');
      }

      const data = await response.json();
      await fetchTasks();
      return data.task;
    } catch (err) {
      setError(err instanceof Error ? err.message : '未知错误');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [fetchTasks]);

  const deleteTask = useCallback(async (taskId: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`/api/backend/tasks/${taskId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('删除任务失败');
      }

      await fetchTasks();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : '未知错误');
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [fetchTasks]);

  const retryTask = useCallback(async (taskId: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`/api/backend/tasks/${taskId}/retry`, {
        method: 'POST',
      });

      if (!response.ok) {
        throw new Error('重试任务失败');
      }

      await fetchTasks();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : '未知错误');
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [fetchTasks]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  return {
    tasks,
    isLoading,
    error,
    createTask,
    updateTask,
    deleteTask,
    retryTask,
    refetch: fetchTasks,
  };
};
