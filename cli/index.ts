#!/usr/bin/env node

// Check for --insecure flag early and set environment variable
// This must be done before any HTTPS modules are loaded
if (process.argv.includes('--insecure')) {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
}

import { Command } from "commander";
import { generateKeyCommand } from "./commands/generate-key.js";
import { createDidCommand } from "./commands/create-did.js";
import { createAccountCommand } from "./commands/create-account.js";
import { activateCommand } from "./commands/activate.js";
import { wizardCommand } from "./commands/wizard.js";
import { createProfileCommand } from "./commands/create-profile.js";

const program = new Command();

program
  .name("atproto-did-web")
  .description("CLI tool for creating did:web-based ATProto accounts")
  .version("0.1.0");

// Register commands
generateKeyCommand(program);
createDidCommand(program);
createAccountCommand(program);
activateCommand(program);
wizardCommand(program);
createProfileCommand(program);

program.parse();
