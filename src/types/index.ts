export interface TaskDefinition {
  id: string;
  name: string;
  description: string;
  promptTemplate: string;
  tools?: string[];
  config?: Record<string, any>;
}

export interface TaskRun {
  id: string;
  taskId: string;
  startedAt: string;
  finishedAt?: string;
  status: 'running' | 'completed' | 'failed';
  inputJson: Record<string, any>;
  outputText?: string;
  logJson?: Record<string, any>;
}

export interface LLMConfig {
  provider: 'openai' | 'anthropic';
  model?: string;
  apiKey?: string;
  maxTokens?: number;
  temperature?: number;
}
