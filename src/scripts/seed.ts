#!/usr/bin/env node

/**
 * Seed script to populate the database with demo task runs
 */

import { TaskRunStorage } from '../services/storage';
import { TaskRun } from '../types';
import { v4 as uuidv4 } from 'uuid';
import logger from '../lib/logger';

async function seed() {
  logger.info('Starting seed process...');

  const storage = new TaskRunStorage();

  const sampleRuns: Omit<TaskRun, 'id'>[] = [
    // Successful email reply runs
    {
      taskId: 'email-reply',
      startedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      finishedAt: new Date(Date.now() - 86400000 * 2 + 3500).toISOString(),
      status: 'completed',
      inputJson: {
        from: 'john.doe@example.com',
        subject: 'Meeting Request',
        body: 'Hi, I would like to schedule a meeting next week to discuss the project.',
        context: 'Accept the meeting and suggest Tuesday at 2pm'
      },
      outputText: `Dear John,

Thank you for reaching out. I would be happy to meet with you to discuss the project.

I have availability next Tuesday at 2pm. Would this time work for you? If not, please let me know your preferred times and I'll do my best to accommodate.

Looking forward to our discussion.

Best regards`,
      logJson: {
        duration: 3500,
        provider: 'anthropic',
        model: 'claude-3-5-sonnet-20241022',
        tokensUsed: 234,
        toolsUsed: ['email_formatter', 'tone_analyzer']
      }
    },
    {
      taskId: 'email-reply',
      startedAt: new Date(Date.now() - 86400000).toISOString(),
      finishedAt: new Date(Date.now() - 86400000 + 2800).toISOString(),
      status: 'completed',
      inputJson: {
        from: 'client@company.com',
        subject: 'Project Update Request',
        body: 'Could you provide an update on the current status of the project?',
        context: 'Provide a brief positive update, mention we are on track'
      },
      outputText: `Hi there,

Thanks for checking in! I'm pleased to report that the project is progressing smoothly and we're on track to meet our milestones.

We've completed the initial phase and are now moving into implementation. I'll send you a more detailed update by end of week with specifics on what we've accomplished and what's coming next.

Please let me know if you have any specific questions or concerns.

Best regards`,
      logJson: {
        duration: 2800,
        provider: 'anthropic',
        model: 'claude-3-5-sonnet-20241022',
        tokensUsed: 198,
        toolsUsed: ['email_formatter', 'tone_analyzer']
      }
    },
    // Successful markdown summarization runs
    {
      taskId: 'summarize-markdown',
      startedAt: new Date(Date.now() - 86400000 * 3).toISOString(),
      finishedAt: new Date(Date.now() - 86400000 * 3 + 4200).toISOString(),
      status: 'completed',
      inputJson: {
        content: `# Project Overview

This project implements a task runner system that allows users to define and execute AI-powered tasks through YAML configuration files.

## Key Features

- YAML-based task definitions
- Support for OpenAI and Anthropic LLM providers
- Local SQLite storage for task execution history
- Extensible tool system
- CLI interface for easy interaction

## Architecture

The system is built using TypeScript and Node.js, with a clear separation between the task definition layer, execution layer, and storage layer.`
      },
      outputText: `- Main topic: AI-powered task runner system with YAML configuration

- Key points:
  • Enables users to define and execute AI tasks through YAML files
  • Supports multiple LLM providers (OpenAI and Anthropic)
  • Includes local SQLite storage for execution history tracking
  • Features an extensible tool system for enhanced functionality
  • Provides a user-friendly CLI interface

- Conclusion: This is a well-structured TypeScript/Node.js system with clear architectural separation between task definition, execution, and storage layers.`,
      logJson: {
        duration: 4200,
        provider: 'openai',
        model: 'gpt-4',
        tokensUsed: 312,
        toolsUsed: ['file_reader', 'text_analyzer']
      }
    },
    // Code review runs
    {
      taskId: 'code-review',
      startedAt: new Date(Date.now() - 3600000).toISOString(),
      finishedAt: new Date(Date.now() - 3600000 + 5500).toISOString(),
      status: 'completed',
      inputJson: {
        language: 'typescript',
        code: `function processUser(user: any) {
  if (user.name) {
    return user.name.toUpperCase();
  }
  return "Unknown";
}`
      },
      outputText: `Code Review:

1. Code Quality and Readability
   - Function name is clear and descriptive
   - Logic is straightforward and easy to follow
   - Consider adding JSDoc comments for documentation

2. Potential Bugs or Issues
   - Using 'any' type defeats the purpose of TypeScript
   - No null/undefined checks for user parameter
   - Assumes user.name is a string without verification

3. Performance Considerations
   - Performance is fine for this simple function
   - String operations are efficient

4. Best Practices and Improvements
   - Define a proper interface for the user type
   - Add input validation
   - Consider using optional chaining: user?.name?.toUpperCase()
   - Use a more descriptive default return value

5. Security Concerns
   - No major security issues for this isolated function
   - In a larger context, validate user input before processing

Recommended refactor:
\`\`\`typescript
interface User {
  name?: string;
}

function processUser(user: User): string {
  return user?.name?.toUpperCase() ?? 'Unknown User';
}
\`\`\``,
      logJson: {
        duration: 5500,
        provider: 'openai',
        model: 'gpt-4',
        tokensUsed: 445,
        toolsUsed: ['static_analyzer', 'security_scanner']
      }
    },
    // A failed run for demonstration
    {
      taskId: 'email-reply',
      startedAt: new Date(Date.now() - 7200000).toISOString(),
      finishedAt: new Date(Date.now() - 7200000 + 1200).toISOString(),
      status: 'failed',
      inputJson: {
        from: 'test@example.com',
        subject: 'Test',
        body: 'Test body'
      },
      logJson: {
        error: 'API key not configured',
        duration: 1200
      }
    }
  ];

  logger.info(`Inserting ${sampleRuns.length} sample task runs...`);

  for (const run of sampleRuns) {
    const taskRun: TaskRun = {
      id: uuidv4(),
      ...run
    };
    storage.create(taskRun);
    logger.debug(`Created task run: ${taskRun.id} for task: ${taskRun.taskId}`);
  }

  storage.close();

  logger.info(`✓ Seed completed successfully! Created ${sampleRuns.length} task runs.`);
  console.log(`\n✓ Seed completed! ${sampleRuns.length} sample task runs created.`);
  console.log('\nYou can now run:');
  console.log('  - agent list              (to see available tasks)');
  console.log('  - agent history <task>    (to see run history)');
  console.log('  - agent run <task> --input \'{"key": "value"}\'  (to run a task)\n');
}

// Run seed
seed().catch(error => {
  logger.error('Seed failed:', error);
  console.error('Seed failed:', error);
  process.exit(1);
});
