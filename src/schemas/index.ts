import { z } from 'zod';

// Task Definition Schema
export const TaskDefinitionSchema = z.object({
  id: z.string().min(1, 'Task ID is required'),
  name: z.string().min(1, 'Task name is required'),
  description: z.string().default(''),
  promptTemplate: z.string().min(1, 'Prompt template is required'),
  tools: z.array(z.string()).optional().default([]),
  config: z.record(z.any()).optional().default({})
});

// LLM Config Schema
export const LLMConfigSchema = z.object({
  provider: z.enum(['openai', 'anthropic']),
  model: z.string().optional(),
  apiKey: z.string().optional(),
  maxTokens: z.number().int().positive().optional(),
  temperature: z.number().min(0).max(2).optional()
});

// Task Run Input Schema
export const TaskRunInputSchema = z.record(z.any());

// Task Run Schema
export const TaskRunSchema = z.object({
  id: z.string().uuid(),
  taskId: z.string().min(1),
  startedAt: z.string().datetime(),
  finishedAt: z.string().datetime().optional(),
  status: z.enum(['running', 'completed', 'failed']),
  inputJson: z.record(z.any()),
  outputText: z.string().optional(),
  logJson: z.record(z.any()).optional()
});

// CLI Command Options Schemas
export const RunTaskOptionsSchema = z.object({
  input: z.string().refine((val) => {
    try {
      JSON.parse(val);
      return true;
    } catch {
      return false;
    }
  }, { message: 'Input must be valid JSON' })
});

export const HistoryOptionsSchema = z.object({
  limit: z.string().refine((val) => {
    const num = parseInt(val, 10);
    return !isNaN(num) && num > 0 && num <= 1000;
  }, { message: 'Limit must be a positive number between 1 and 1000' })
});

// Validation helper function
export function validateData<T>(schema: z.ZodSchema<T>, data: unknown): T {
  const result = schema.safeParse(data);

  if (!result.success) {
    const errors = result.error.errors.map(err => `${err.path.join('.')}: ${err.message}`).join(', ');
    throw new Error(`Validation failed: ${errors}`);
  }

  return result.data;
}
