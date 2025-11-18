import { Command } from 'commander';
import { TaskLoader } from '../services/taskLoader';
import { TaskRunner } from '../services/taskRunner';
import { TaskRunStorage } from '../services/storage';

export function registerCommands(program: Command): void {
  const taskLoader = new TaskLoader();
  const storage = new TaskRunStorage();
  const taskRunner = new TaskRunner(storage);

  // Command: init-task
  program
    .command('init-task')
    .description('Create a sample task YAML file')
    .argument('[name]', 'Name of the task', 'sample-task')
    .action((name: string) => {
      try {
        const filePath = taskLoader.createSampleTask(name);
        console.log(`✓ Created sample task at: ${filePath}`);
      } catch (error: any) {
        console.error(`Error creating task: ${error.message}`);
        process.exit(1);
      }
    });

  // Command: list
  program
    .command('list')
    .description('List all available tasks')
    .action(() => {
      try {
        const tasks = taskLoader.loadAll();

        if (tasks.length === 0) {
          console.log('No tasks found. Create a task using "agent init-task"');
          return;
        }

        console.log(`\nFound ${tasks.length} task(s):\n`);
        tasks.forEach(task => {
          console.log(`  ${task.name} (${task.id})`);
          console.log(`    Description: ${task.description || 'N/A'}`);
          console.log(`    Tools: ${task.tools?.length ? task.tools.join(', ') : 'none'}`);
          console.log(`    Provider: ${task.config?.provider || 'openai'}`);
          console.log('');
        });
      } catch (error: any) {
        console.error(`Error listing tasks: ${error.message}`);
        process.exit(1);
      }
    });

  // Command: run
  program
    .command('run')
    .description('Run a task with the given input')
    .argument('<task-name>', 'Name or ID of the task to run')
    .option('-i, --input <json>', 'Input data as JSON string', '{}')
    .action(async (taskName: string, options: { input: string }) => {
      try {
        // Find the task
        const task = taskLoader.findTask(taskName);
        if (!task) {
          console.error(`Task not found: ${taskName}`);
          process.exit(1);
        }

        // Parse input JSON
        let input: Record<string, any>;
        try {
          input = JSON.parse(options.input);
        } catch (error) {
          console.error(`Invalid JSON input: ${options.input}`);
          process.exit(1);
        }

        console.log(`\n🚀 Running task: ${task.name}`);
        console.log(`   Input: ${JSON.stringify(input)}\n`);

        // Execute the task
        const taskRun = await taskRunner.executeTask(task, input);

        if (taskRun.status === 'completed') {
          console.log(`\n✓ Task completed successfully!`);
          console.log(`\nOutput:\n${taskRun.outputText}\n`);
          console.log(`Run ID: ${taskRun.id}`);
        } else {
          console.error(`\n✗ Task failed`);
          console.error(`Error: ${taskRun.logJson?.error || 'Unknown error'}`);
          process.exit(1);
        }
      } catch (error: any) {
        console.error(`\nError running task: ${error.message}`);
        process.exit(1);
      }
    });

  // Command: history
  program
    .command('history')
    .description('Show run history for a task')
    .argument('<task-name>', 'Name or ID of the task')
    .option('-n, --limit <number>', 'Number of recent runs to show', '10')
    .action((taskName: string, options: { limit: string }) => {
      try {
        // Find the task
        const task = taskLoader.findTask(taskName);
        if (!task) {
          console.error(`Task not found: ${taskName}`);
          process.exit(1);
        }

        const limit = parseInt(options.limit, 10);
        const runs = taskRunner.getHistory(task.id, limit);

        if (runs.length === 0) {
          console.log(`\nNo run history found for task: ${task.name}`);
          return;
        }

        console.log(`\nRun history for ${task.name} (last ${runs.length} runs):\n`);

        runs.forEach((run, index) => {
          const duration = run.finishedAt
            ? new Date(run.finishedAt).getTime() - new Date(run.startedAt).getTime()
            : 0;
          const durationStr = duration > 0 ? `${(duration / 1000).toFixed(2)}s` : 'N/A';

          console.log(`${index + 1}. Run ID: ${run.id}`);
          console.log(`   Status: ${run.status}`);
          console.log(`   Started: ${new Date(run.startedAt).toLocaleString()}`);
          console.log(`   Duration: ${durationStr}`);
          console.log(`   Input: ${JSON.stringify(run.inputJson)}`);
          if (run.status === 'completed' && run.outputText) {
            const preview = run.outputText.substring(0, 100);
            console.log(`   Output: ${preview}${run.outputText.length > 100 ? '...' : ''}`);
          }
          if (run.status === 'failed' && run.logJson?.error) {
            console.log(`   Error: ${run.logJson.error}`);
          }
          console.log('');
        });
      } catch (error: any) {
        console.error(`Error fetching history: ${error.message}`);
        process.exit(1);
      }
    });
}
