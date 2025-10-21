#!/usr/bin/env node

/**
 * Trade Simulator - CLI Entry Point
 */

import { Command } from 'commander';
import { config } from 'dotenv';

// Load environment variables
config();

const program = new Command();

program
  .name('trade-sim')
  .description('Stock trade simulation and portfolio performance analysis')
  .version('0.1.0');

// Commands will be added in later tickets
program
  .command('simulate')
  .description('Run a trade simulation')
  .argument('<file>', 'Path to trades file (CSV or JSON)')
  .action(() => {
    console.log('Simulate command - Coming soon!');
  });

program.parse();
