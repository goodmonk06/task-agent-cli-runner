import { v4 as uuidv4 } from 'uuid';
import { TaskDefinition, TaskRun, LLMConfig } from '../types';
import { LLMClient } from './llmClient';
import { TaskRunStorage } from './storage';
import { processPromptTemplate } from '../utils/promptTemplate';

export class TaskRunner {
  private storage: TaskRunStorage;

  constructor(storage: TaskRunStorage) {
    this.storage = storage;
  }

  /**
   * Execute a task with the given input
   */
  async executeTask(task: TaskDefinition, input: Record<string, any>): Promise<TaskRun> {
    // Create a new task run
    const taskRun: TaskRun = {
      id: uuidv4(),
      taskId: task.id,
      startedAt: new Date().toISOString(),
      status: 'running',
      inputJson: input
    };

    // Save the initial task run
    this.storage.create(taskRun);

    try {
      // Process the prompt template
      const prompt = processPromptTemplate(task.promptTemplate, input);

      // Get LLM configuration from task config or use defaults
      const llmConfig: LLMConfig = {
        provider: task.config?.provider || 'openai',
        model: task.config?.model,
        maxTokens: task.config?.maxTokens,
        temperature: task.config?.temperature
      };

      // Create LLM client and get completion
      const llmClient = new LLMClient(llmConfig);
      const { text, toolsUsed } = await llmClient.complete(prompt, task.tools);

      // Update task run with results
      taskRun.finishedAt = new Date().toISOString();
      taskRun.status = 'completed';
      taskRun.outputText = text;
      taskRun.logJson = {
        prompt,
        toolsUsed,
        provider: llmConfig.provider,
        model: llmConfig.model
      };

      this.storage.update(taskRun);

      return taskRun;
    } catch (error: any) {
      // Update task run with error
      taskRun.finishedAt = new Date().toISOString();
      taskRun.status = 'failed';
      taskRun.logJson = {
        error: error.message,
        stack: error.stack
      };

      this.storage.update(taskRun);

      throw error;
    }
  }

  /**
   * Get task run history for a specific task
   */
  getHistory(taskId: string, limit: number = 10): TaskRun[] {
    return this.storage.getByTaskId(taskId, limit);
  }

  /**
   * Get a specific task run by ID
   */
  getTaskRun(runId: string): TaskRun | null {
    return this.storage.getById(runId);
  }
}
