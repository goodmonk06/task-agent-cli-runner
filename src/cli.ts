#!/usr/bin/env node

import 'dotenv/config';
import { Command } from 'commander';
import { registerCommands } from './commands';

const program = new Command();

program
  .name('agent')
  .description('CLI-based AI task agent runner')
  .version('1.0.0');

registerCommands(program);

program.parse(process.argv);
