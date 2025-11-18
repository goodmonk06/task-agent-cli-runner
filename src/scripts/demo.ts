#!/usr/bin/env node

/**
 * Demo script that shows end-to-end workflow
 * This will run a task (if API keys are configured) or show what would happen
 */

import 'dotenv/config';
import { TaskLoader } from '../services/taskLoader';
import { TaskRunner } from '../services/taskRunner';
import { TaskRunStorage } from '../services/storage';
import logger from '../lib/logger';
import { metrics } from '../lib/metrics';

async function demo() {
  console.log('\n' + '='.repeat(60));
  console.log('  Task Agent CLI Runner - Demo');
  console.log('='.repeat(60) + '\n');

  try {
    // Initialize components
    const taskLoader = new TaskLoader();
    const storage = new TaskRunStorage();
    const taskRunner = new TaskRunner(storage);

    // List available tasks
    console.log('[*] Available Tasks:\n');
    const tasks = taskLoader.loadAll();

    if (tasks.length === 0) {
      console.log('  No tasks found. Run "agent init-task" to create one.\n');
      return;
    }

    tasks.forEach((task, index) => {
      console.log(`  ${index + 1}. ${task.name} (${task.id})`);
      console.log(`     ${task.description}`);
      console.log(`     Provider: ${task.config?.provider || 'openai'}\n`);
    });

    // Check if API keys are configured
    const hasOpenAI = !!process.env.OPENAI_API_KEY;
    const hasAnthropic = !!process.env.ANTHROPIC_API_KEY;

    console.log('[*] API Keys Status:');
    console.log(`   OpenAI:    ${hasOpenAI ? '[OK] Configured' : '[X] Not configured'}`);
    console.log(`   Anthropic: ${hasAnthropic ? '[OK] Configured' : '[X] Not configured'}\n`);

    if (!hasOpenAI && !hasAnthropic) {
      console.log('[!] No API keys configured.');
      console.log('   To run tasks, set OPENAI_API_KEY or ANTHROPIC_API_KEY in your .env file.\n');
      console.log('   Example .env:');
      console.log('   OPENAI_API_KEY=sk-...');
      console.log('   ANTHROPIC_API_KEY=sk-ant-...\n');
      return;
    }

    // Run a demo task
    const demoTask = tasks.find(t =>
      (t.config?.provider === 'openai' && hasOpenAI) ||
      (t.config?.provider === 'anthropic' && hasAnthropic) ||
      (!t.config?.provider && hasOpenAI)
    );

    if (!demoTask) {
      console.log('[!] No compatible task found for your configured API keys.\n');
      return;
    }

    console.log(`[*] Running Demo Task: ${demoTask.name}\n`);

    // Prepare demo input based on task
    let demoInput: Record<string, any> = {};

    if (demoTask.id === 'email-reply') {
      demoInput = {
        from: 'demo@example.com',
        subject: 'Quick Question',
        body: 'Hi, I wanted to ask about the status of my request.',
        context: 'Provide a friendly response saying you will check and get back soon'
      };
    } else if (demoTask.id === 'summarize-markdown') {
      demoInput = {
        content: '# Task Agent CLI Runner\n\n' +
          'A powerful CLI tool for running AI-powered tasks. ' +
          'Supports multiple LLM providers and YAML-based task definitions.\n\n' +
          '## Features\n' +
          '- Easy task configuration\n' +
          '- Multiple LLM providers\n' +
          '- Local task history storage'
      };
    } else if (demoTask.id === 'code-review') {
      demoInput = {
        language: 'javascript',
        code: 'function add(a, b) { return a + b; }'
      };
    } else {
      demoInput = { input: 'This is a demo input for testing the task agent system.' };
    }

    console.log('[*] Input:');
    console.log(JSON.stringify(demoInput, null, 2));
    console.log('');

    // Execute the task
    const startTime = Date.now();
    const taskRun = await taskRunner.executeTask(demoTask, demoInput);
    const duration = Date.now() - startTime;

    console.log('[OK] Task Completed!\n');
    console.log('[*] Output:');
    console.log('-'.repeat(60));
    console.log(taskRun.outputText);
    console.log('-'.repeat(60));
    console.log('');

    console.log('[*] Execution Details:');
    console.log(`   Run ID:       ${taskRun.id}`);
    console.log(`   Duration:     ${duration}ms`);
    console.log(`   Status:       ${taskRun.status}`);
    console.log(`   Provider:     ${taskRun.logJson?.provider || 'N/A'}`);
    console.log(`   Model:        ${taskRun.logJson?.model || 'N/A'}`);
    console.log(`   Tokens Used:  ${taskRun.logJson?.tokensUsed || 'N/A'}`);
    console.log('');

    console.log('[*] Metrics Summary:');
    metrics.printSummary();

    console.log('\n[*] Next Steps:');
    console.log('   - Run "agent list" to see all tasks');
    console.log('   - Run "agent run <task-name> --input \\\'{ ... }\\\'" to execute a task');
    console.log(`   - Run "agent history ${demoTask.id}" to see execution history`);
    console.log('   - Check logs/ directory for detailed logs\n');

  } catch (error: any) {
    logger.error('Demo failed:', error);
    console.error('\n[ERROR] Demo failed:', error.message);
    console.error('\nCheck logs/error.log for details.\n');
    process.exit(1);
  }
}

// Run demo
demo().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
