import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'js-yaml';
import { TaskDefinition } from '../types';
import { TaskDefinitionSchema, validateData } from '../schemas';
import logger from '../lib/logger';
import { ValidationError, NotFoundError } from '../lib/errors';

export class TaskLoader {
  private tasksDir: string;

  constructor(tasksDir: string = path.join(process.cwd(), 'tasks')) {
    this.tasksDir = tasksDir;
    logger.info(`TaskLoader initialized with directory: ${tasksDir}`);
  }

  /**
   * Load all task definitions from YAML files in the tasks directory
   */
  loadAll(): TaskDefinition[] {
    if (!fs.existsSync(this.tasksDir)) {
      logger.warn(`Tasks directory does not exist: ${this.tasksDir}`);
      return [];
    }

    const files = fs.readdirSync(this.tasksDir)
      .filter(file => file.endsWith('.yml') || file.endsWith('.yaml'));

    logger.info(`Found ${files.length} task files in ${this.tasksDir}`);

    const tasks: TaskDefinition[] = [];

    for (const file of files) {
      const filePath = path.join(this.tasksDir, file);
      try {
        const task = this.loadTask(filePath);
        tasks.push(task);
        logger.debug(`Loaded task: ${task.id} from ${file}`);
      } catch (error) {
        logger.error(`Error loading task from ${file}:`, error);
      }
    }

    return tasks;
  }

  /**
   * Load a single task definition from a YAML file
   */
  loadTask(filePath: string): TaskDefinition {
    try {
      const content = fs.readFileSync(filePath, 'utf8');
      const data = yaml.load(content) as any;

      // Validate using zod schema
      const validatedTask = validateData(TaskDefinitionSchema, data) as TaskDefinition;

      logger.info(`Successfully loaded and validated task: ${validatedTask.id}`);
      return validatedTask;
    } catch (error) {
      logger.error(`Failed to load task from ${filePath}:`, error);
      throw new ValidationError(`Invalid task definition in ${filePath}`, { error });
    }
  }

  /**
   * Find a task by name or id
   */
  findTask(nameOrId: string): TaskDefinition | null {
    const tasks = this.loadAll();
    const task = tasks.find(t => t.name === nameOrId || t.id === nameOrId) || null;

    if (!task) {
      logger.warn(`Task not found: ${nameOrId}`);
      return null;
    }

    logger.info(`Found task: ${task.id}`);
    return task;
  }

  /**
   * Find a task by name or id (throws if not found)
   */
  findTaskOrThrow(nameOrId: string): TaskDefinition {
    const task = this.findTask(nameOrId);
    if (!task) {
      throw new NotFoundError('Task', nameOrId);
    }
    return task;
  }

  /**
   * Create a sample task YAML file
   */
  createSampleTask(taskName: string): string {
    const taskId = taskName.toLowerCase().replace(/\s+/g, '-');
    const fileName = `${taskId}.yml`;
    const filePath = path.join(this.tasksDir, fileName);

    if (!fs.existsSync(this.tasksDir)) {
      fs.mkdirSync(this.tasksDir, { recursive: true });
    }

    const sampleTask = {
      id: taskId,
      name: taskName,
      description: `Sample task: ${taskName}`,
      promptTemplate: 'You are a helpful assistant. User input: {{input}}',
      tools: [],
      config: {
        provider: 'openai',
        model: 'gpt-4',
        maxTokens: 1000,
        temperature: 0.7
      }
    };

    const yamlContent = yaml.dump(sampleTask);
    fs.writeFileSync(filePath, yamlContent, 'utf8');

    return filePath;
  }
}
