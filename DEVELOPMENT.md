# Development Guide

## Project Structure

```
atproto-did-web-cli/
├── cli/                    # CLI commands
│   ├── index.ts           # Main entry point
│   └── commands/          # Individual commands
│       ├── generate-key.ts
│       ├── create-did.ts
│       ├── create-account.ts
│       ├── activate.ts
│       └── wizard.ts
├── lib/                   # Core business logic
│   └── core.ts           # Reusable functions
└── dist/                  # Built output (gitignored)
```

## Development

### Install Dependencies

```bash
npm install
```

### Run in Development Mode

```bash
npm run dev -- <command>
```

Examples:
```bash
npm run dev -- --help
npm run dev -- generate-key --show-public
npm run dev -- wizard
```

### Build

```bash
npm run build
```

This compiles TypeScript to JavaScript in the `dist/` directory.

### Test Built Version

```bash
node dist/cli/index.js --help
```

## Testing Locally

### Link Package Globally

```bash
npm link
```

Now you can use it anywhere:

```bash
atproto-did-web wizard
atproto-did-web generate-key
```

### Unlink

```bash
npm unlink -g atproto-did-web-cli
```

## Publishing to npm

1. Make sure you're logged in to npm:
   ```bash
   npm login
   ```

2. Update version in `package.json`

3. Build and publish:
   ```bash
   npm publish
   ```

## Adding New Commands

1. Create a new file in `cli/commands/`
2. Export a function that takes a `Command` instance
3. Add the command registration to `cli/index.ts`

Example:

```typescript
// cli/commands/my-command.ts
import { Command } from "commander";

export function myCommand(program: Command) {
  program
    .command("my-command")
    .description("Description of my command")
    .option("-f, --flag", "A flag option")
    .action(async (options) => {
      // Implementation
    });
}
```

```typescript
// cli/index.ts
import { myCommand } from "./commands/my-command.js";
// ...
myCommand(program);
```

## Core Library

The `lib/core.ts` file contains all the business logic:
- Key generation
- DID document creation
- JWT signing
- Account creation/activation

Keep UI concerns in the CLI commands, and pure logic in core.

## Dependencies

### Runtime
- `@atproto/api` - ATProto API client
- `@atproto/crypto` - Cryptographic operations
- `commander` - CLI framework
- `@inquirer/prompts` - Interactive prompts
- `chalk` - Terminal colors
- `uint8arrays` - Byte array utilities

### Development
- `typescript` - TypeScript compiler
- `tsx` - Run TypeScript directly (dev)
- `@types/node` - Node.js type definitions
