import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { TaskRunStorage } from './storage';
import { TaskRun } from '../types';
import * as fs from 'fs';
import * as path from 'path';

describe('TaskRunStorage', () => {
  let storage: TaskRunStorage;
  const testDbPath = path.join(process.cwd(), 'test-runs.db');

  beforeEach(() => {
    // Clean up test database if it exists
    if (fs.existsSync(testDbPath)) {
      fs.unlinkSync(testDbPath);
    }
    storage = new TaskRunStorage(testDbPath);
  });

  afterEach(() => {
    storage.close();
    if (fs.existsSync(testDbPath)) {
      fs.unlinkSync(testDbPath);
    }
  });

  describe('create and getById', () => {
    it('should create and retrieve a task run', () => {
      const taskRun: TaskRun = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        taskId: 'test-task',
        startedAt: '2024-01-01T00:00:00.000Z',
        status: 'running',
        inputJson: { name: 'test' }
      };

      storage.create(taskRun);
      const retrieved = storage.getById(taskRun.id);

      expect(retrieved).toMatchObject({
        id: taskRun.id,
        taskId: taskRun.taskId,
        startedAt: taskRun.startedAt,
        status: taskRun.status,
        inputJson: taskRun.inputJson
      });
    });

    it('should return null for non-existent task run', () => {
      const retrieved = storage.getById('non-existent-id');
      expect(retrieved).toBeNull();
    });
  });

  describe('update', () => {
    it('should update a task run', () => {
      const taskRun: TaskRun = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        taskId: 'test-task',
        startedAt: '2024-01-01T00:00:00.000Z',
        status: 'running',
        inputJson: { name: 'test' }
      };

      storage.create(taskRun);

      const updated: TaskRun = {
        ...taskRun,
        finishedAt: '2024-01-01T00:01:00.000Z',
        status: 'completed',
        outputText: 'Success!',
        logJson: { duration: 60000 }
      };

      storage.update(updated);
      const retrieved = storage.getById(taskRun.id);

      expect(retrieved).toEqual(updated);
    });
  });

  describe('getByTaskId', () => {
    it('should retrieve task runs for a specific task', () => {
      const taskRuns: TaskRun[] = [
        {
          id: '123e4567-e89b-12d3-a456-426614174001',
          taskId: 'task-a',
          startedAt: '2024-01-01T00:00:00.000Z',
          status: 'completed',
          inputJson: {}
        },
        {
          id: '123e4567-e89b-12d3-a456-426614174002',
          taskId: 'task-a',
          startedAt: '2024-01-01T00:01:00.000Z',
          status: 'completed',
          inputJson: {}
        },
        {
          id: '123e4567-e89b-12d3-a456-426614174003',
          taskId: 'task-b',
          startedAt: '2024-01-01T00:02:00.000Z',
          status: 'completed',
          inputJson: {}
        }
      ];

      taskRuns.forEach(tr => storage.create(tr));

      const taskARuns = storage.getByTaskId('task-a');
      expect(taskARuns).toHaveLength(2);
      expect(taskARuns.every(tr => tr.taskId === 'task-a')).toBe(true);
    });

    it('should respect limit parameter', () => {
      const taskRuns: TaskRun[] = [];
      for (let i = 0; i < 20; i++) {
        taskRuns.push({
          id: `123e4567-e89b-12d3-a456-42661417400${i}`,
          taskId: 'test-task',
          startedAt: new Date(Date.now() + i * 1000).toISOString(),
          status: 'completed',
          inputJson: {}
        });
      }

      taskRuns.forEach(tr => storage.create(tr));

      const limited = storage.getByTaskId('test-task', 5);
      expect(limited).toHaveLength(5);
    });

    it('should return runs in descending order by startedAt', () => {
      const taskRuns: TaskRun[] = [
        {
          id: '123e4567-e89b-12d3-a456-426614174001',
          taskId: 'test-task',
          startedAt: '2024-01-01T00:00:00.000Z',
          status: 'completed',
          inputJson: {}
        },
        {
          id: '123e4567-e89b-12d3-a456-426614174002',
          taskId: 'test-task',
          startedAt: '2024-01-01T00:02:00.000Z',
          status: 'completed',
          inputJson: {}
        },
        {
          id: '123e4567-e89b-12d3-a456-426614174003',
          taskId: 'test-task',
          startedAt: '2024-01-01T00:01:00.000Z',
          status: 'completed',
          inputJson: {}
        }
      ];

      taskRuns.forEach(tr => storage.create(tr));

      const runs = storage.getByTaskId('test-task');
      expect(runs[0].startedAt).toBe('2024-01-01T00:02:00.000Z');
      expect(runs[1].startedAt).toBe('2024-01-01T00:01:00.000Z');
      expect(runs[2].startedAt).toBe('2024-01-01T00:00:00.000Z');
    });
  });

  describe('getAll', () => {
    it('should retrieve all task runs', () => {
      const taskRuns: TaskRun[] = [
        {
          id: '123e4567-e89b-12d3-a456-426614174001',
          taskId: 'task-a',
          startedAt: '2024-01-01T00:00:00.000Z',
          status: 'completed',
          inputJson: {}
        },
        {
          id: '123e4567-e89b-12d3-a456-426614174002',
          taskId: 'task-b',
          startedAt: '2024-01-01T00:01:00.000Z',
          status: 'completed',
          inputJson: {}
        }
      ];

      taskRuns.forEach(tr => storage.create(tr));

      const all = storage.getAll();
      expect(all).toHaveLength(2);
    });

    it('should respect limit parameter', () => {
      const taskRuns: TaskRun[] = [];
      for (let i = 0; i < 100; i++) {
        taskRuns.push({
          id: `123e4567-e89b-12d3-a456-42661417${String(i).padStart(4, '0')}`,
          taskId: 'test-task',
          startedAt: new Date(Date.now() + i * 1000).toISOString(),
          status: 'completed',
          inputJson: {}
        });
      }

      taskRuns.forEach(tr => storage.create(tr));

      const limited = storage.getAll(10);
      expect(limited).toHaveLength(10);
    });
  });

  describe('complex scenarios', () => {
    it('should handle task run with all fields', () => {
      const taskRun: TaskRun = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        taskId: 'complex-task',
        startedAt: '2024-01-01T00:00:00.000Z',
        finishedAt: '2024-01-01T00:01:00.000Z',
        status: 'completed',
        inputJson: {
          name: 'test',
          nested: { value: 123 },
          array: [1, 2, 3]
        },
        outputText: 'This is the output text',
        logJson: {
          duration: 60000,
          provider: 'openai',
          model: 'gpt-4',
          tokensUsed: 150
        }
      };

      storage.create(taskRun);
      const retrieved = storage.getById(taskRun.id);

      expect(retrieved).toEqual(taskRun);
      expect(retrieved?.inputJson.nested.value).toBe(123);
      expect(retrieved?.logJson?.tokensUsed).toBe(150);
    });
  });
});
