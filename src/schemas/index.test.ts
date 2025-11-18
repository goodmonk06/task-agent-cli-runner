import { describe, it, expect } from 'vitest';
import {
  TaskDefinitionSchema,
  LLMConfigSchema,
  TaskRunInputSchema,
  RunTaskOptionsSchema,
  HistoryOptionsSchema,
  validateData
} from './index';

describe('Schemas', () => {
  describe('TaskDefinitionSchema', () => {
    it('should validate valid task definition', () => {
      const validTask = {
        id: 'test-task',
        name: 'Test Task',
        description: 'A test task',
        promptTemplate: 'Hello {{name}}',
        tools: ['tool1', 'tool2'],
        config: { provider: 'openai' }
      };

      const result = validateData(TaskDefinitionSchema, validTask);
      expect(result).toEqual(validTask);
    });

    it('should provide defaults for optional fields', () => {
      const minimalTask = {
        id: 'test',
        name: 'Test',
        promptTemplate: 'Test prompt'
      };

      const result = validateData(TaskDefinitionSchema, minimalTask);
      expect(result.description).toBe('');
      expect(result.tools).toEqual([]);
      expect(result.config).toEqual({});
    });

    it('should reject task without required fields', () => {
      const invalidTask = {
        id: 'test'
      };

      expect(() => validateData(TaskDefinitionSchema, invalidTask)).toThrow('Validation failed');
    });

    it('should reject empty task id', () => {
      const invalidTask = {
        id: '',
        name: 'Test',
        promptTemplate: 'Test'
      };

      expect(() => validateData(TaskDefinitionSchema, invalidTask)).toThrow();
    });
  });

  describe('LLMConfigSchema', () => {
    it('should validate openai config', () => {
      const config = {
        provider: 'openai',
        model: 'gpt-4',
        maxTokens: 1000,
        temperature: 0.7
      };

      const result = validateData(LLMConfigSchema, config);
      expect(result).toEqual(config);
    });

    it('should validate anthropic config', () => {
      const config = {
        provider: 'anthropic',
        model: 'claude-3-5-sonnet-20241022'
      };

      const result = validateData(LLMConfigSchema, config);
      expect(result.provider).toBe('anthropic');
    });

    it('should reject invalid provider', () => {
      const config = {
        provider: 'invalid'
      };

      expect(() => validateData(LLMConfigSchema, config)).toThrow();
    });

    it('should reject negative maxTokens', () => {
      const config = {
        provider: 'openai',
        maxTokens: -100
      };

      expect(() => validateData(LLMConfigSchema, config)).toThrow();
    });

    it('should reject temperature out of range', () => {
      const config = {
        provider: 'openai',
        temperature: 3.0
      };

      expect(() => validateData(LLMConfigSchema, config)).toThrow();
    });
  });

  describe('RunTaskOptionsSchema', () => {
    it('should validate valid JSON input', () => {
      const options = {
        input: '{"name": "test"}'
      };

      const result = validateData(RunTaskOptionsSchema, options);
      expect(result).toEqual(options);
    });

    it('should reject invalid JSON', () => {
      const options = {
        input: 'not valid json'
      };

      expect(() => validateData(RunTaskOptionsSchema, options)).toThrow();
    });
  });

  describe('HistoryOptionsSchema', () => {
    it('should validate valid limit', () => {
      const options = {
        limit: '10'
      };

      const result = validateData(HistoryOptionsSchema, options);
      expect(result).toEqual(options);
    });

    it('should reject non-numeric limit', () => {
      const options = {
        limit: 'abc'
      };

      expect(() => validateData(HistoryOptionsSchema, options)).toThrow();
    });

    it('should reject zero limit', () => {
      const options = {
        limit: '0'
      };

      expect(() => validateData(HistoryOptionsSchema, options)).toThrow();
    });

    it('should reject limit over 1000', () => {
      const options = {
        limit: '1001'
      };

      expect(() => validateData(HistoryOptionsSchema, options)).toThrow();
    });
  });

  describe('validateData helper', () => {
    it('should throw with descriptive error message', () => {
      const schema = TaskDefinitionSchema;
      const data = { id: '' };

      try {
        validateData(schema, data);
        expect.fail('Should have thrown an error');
      } catch (error: any) {
        expect(error.message).toContain('Validation failed');
        expect(error.message).toContain('id');
      }
    });
  });
});
