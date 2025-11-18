import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'js-yaml';
import { TaskDefinition } from '../types';

export class TaskLoader {
  private tasksDir: string;

  constructor(tasksDir: string = path.join(process.cwd(), 'tasks')) {
    this.tasksDir = tasksDir;
  }

  /**
   * Load all task definitions from YAML files in the tasks directory
   */
  loadAll(): TaskDefinition[] {
    if (!fs.existsSync(this.tasksDir)) {
      return [];
    }

    const files = fs.readdirSync(this.tasksDir)
      .filter(file => file.endsWith('.yml') || file.endsWith('.yaml'));

    const tasks: TaskDefinition[] = [];

    for (const file of files) {
      const filePath = path.join(this.tasksDir, file);
      try {
        const task = this.loadTask(filePath);
        tasks.push(task);
      } catch (error) {
        console.error(`Error loading task from ${file}:`, error);
      }
    }

    return tasks;
  }

  /**
   * Load a single task definition from a YAML file
   */
  loadTask(filePath: string): TaskDefinition {
    const content = fs.readFileSync(filePath, 'utf8');
    const data = yaml.load(content) as any;

    if (!data.id || !data.name || !data.promptTemplate) {
      throw new Error(`Invalid task definition in ${filePath}: missing required fields (id, name, promptTemplate)`);
    }

    return {
      id: data.id,
      name: data.name,
      description: data.description || '',
      promptTemplate: data.promptTemplate,
      tools: data.tools || [],
      config: data.config || {}
    };
  }

  /**
   * Find a task by name or id
   */
  findTask(nameOrId: string): TaskDefinition | null {
    const tasks = this.loadAll();
    return tasks.find(t => t.name === nameOrId || t.id === nameOrId) || null;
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
