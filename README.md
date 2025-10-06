# atproto-did-web-cli
### This is vibe-coded and I haven't tested it extensively or really at all. Use at your own risk. Original credit to [https://atproto-did-web.lukeacl.com](https://atproto-did-web.lukeacl.com)
Command-line tool for creating did:web-based accounts on self-hosted ATProto PDS (Personal Data Server).

## Quick Start

### Interactive Wizard (Recommended)

```bash
npx atproto-did-web-cli wizard
```

### Install Globally

```bash
npm install -g atproto-did-web-cli
atproto-did-web wizard
```

## Features

- **Interactive wizard** - Step-by-step guidance through the entire process
- **Individual commands** - For automation and scripting
- **Key generation** - Create secure Secp256k1 keypairs
- **DID document creation** - Generate proper did:web documents
- **Account management** - Create and activate ATProto accounts
- **DNS helpers** - Shows TXT records needed for custom domains

## Commands

```bash
atproto-did-web wizard              # Interactive wizard
atproto-did-web generate-key        # Generate a private key
atproto-did-web create-did          # Create DID document
atproto-did-web create-account      # Create account on PDS
atproto-did-web activate            # Activate account
```

## Documentation

- [CLI.md](./CLI.md) - Complete command reference
- [QUICKSTART.md](./QUICKSTART.md) - Quick start guide with examples

## What is did:web?

`did:web` is a method for Decentralized Identifiers (DIDs) that uses web domains. This tool helps you create ATProto/Bluesky accounts using your own domain instead of a DID managed by the PDS.

## Requirements

- Node.js 18 or higher
- A domain you control
- A self-hosted ATProto PDS instance

## Web Version

Prefer a graphical interface? Check out the web version that I copied into this tool at [https://atproto-did-web.lukeacl.com](https://atproto-did-web.lukeacl.com)

## License

MIT
