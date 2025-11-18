import { describe, it, expect } from 'vitest';
import { processPromptTemplate } from './promptTemplate';

describe('processPromptTemplate', () => {
  it('should replace single variable', () => {
    const template = 'Hello {{name}}!';
    const input = { name: 'World' };
    const result = processPromptTemplate(template, input);
    expect(result).toBe('Hello World!');
  });

  it('should replace multiple variables', () => {
    const template = 'Hello {{firstName}} {{lastName}}!';
    const input = { firstName: 'John', lastName: 'Doe' };
    const result = processPromptTemplate(template, input);
    expect(result).toBe('Hello John Doe!');
  });

  it('should handle variables appearing multiple times', () => {
    const template = '{{name}} is {{name}}';
    const input = { name: 'awesome' };
    const result = processPromptTemplate(template, input);
    expect(result).toBe('awesome is awesome');
  });

  it('should stringify objects', () => {
    const template = 'Data: {{data}}';
    const input = { data: { foo: 'bar', baz: 123 } };
    const result = processPromptTemplate(template, input);
    expect(result).toContain('"foo": "bar"');
    expect(result).toContain('"baz": 123');
  });

  it('should leave placeholder if variable not found', () => {
    const template = 'Hello {{name}} and {{missing}}!';
    const input = { name: 'World' };
    const result = processPromptTemplate(template, input);
    expect(result).toBe('Hello World and {{missing}}!');
  });

  it('should handle empty input', () => {
    const template = 'Hello {{name}}!';
    const input = {};
    const result = processPromptTemplate(template, input);
    expect(result).toBe('Hello {{name}}!');
  });

  it('should handle template with no variables', () => {
    const template = 'Hello World!';
    const input = { name: 'Test' };
    const result = processPromptTemplate(template, input);
    expect(result).toBe('Hello World!');
  });

  it('should convert numbers to strings', () => {
    const template = 'Count: {{count}}';
    const input = { count: 42 };
    const result = processPromptTemplate(template, input);
    expect(result).toBe('Count: 42');
  });

  it('should convert booleans to strings', () => {
    const template = 'Active: {{active}}';
    const input = { active: true };
    const result = processPromptTemplate(template, input);
    expect(result).toBe('Active: true');
  });

  it('should handle arrays', () => {
    const template = 'Items: {{items}}';
    const input = { items: ['a', 'b', 'c'] };
    const result = processPromptTemplate(template, input);
    expect(result).toContain('"a"');
    expect(result).toContain('"b"');
    expect(result).toContain('"c"');
  });
});
