# atproto-did-web CLI

Command-line tool for creating did:web-based accounts on self-hosted ATProto PDS (Personal Data Server).

## Important Note About SSL Certificates

If your PDS uses a self-signed SSL certificate (common for local development), you'll get SSL errors. Add the `--insecure` flag to any command to bypass SSL verification:

```bash
atproto-did-web wizard --insecure
```

⚠️ **WARNING**: Only use `--insecure` for local development/testing. Never use it with production servers.

## Installation

### Install globally from source

```bash
npm install -g .
```

### Run without installing

```bash
npm run cli -- <command>
```

## Usage

### Interactive Wizard (Recommended for first-time users)

The wizard guides you through the entire process step-by-step:

```bash
atproto-did-web wizard
```

### Individual Commands

For automation or advanced users, you can use individual commands:

#### 1. Generate a Private Key

```bash
# Generate and display a new private key
atproto-did-web generate-key

# Generate and save to file
atproto-did-web generate-key --output private-key.txt

# Show the public key DID too
atproto-did-web generate-key --show-public
```

#### 2. Create a DID Document

```bash
atproto-did-web create-did \
  --private-key <hex-key> \
  --domain example.com \
  --handle user.example.com \
  --pds https://pds.example.com \
  --output did.json
```

This will:
- Generate a DID document for `did:web:example.com`
- Show where to upload it (`https://example.com/.well-known/did.json`)
- Display DNS TXT record info if using a custom domain handle

#### 3. Create an Account

```bash
atproto-did-web create-account \
  --private-key <hex-key> \
  --domain example.com \
  --handle user.example.com \
  --pds https://pds.example.com \
  --email user@example.com \
  --password temporary123 \
  --invite-code <code>  # optional
```

This will:
- Create the account on your PDS
- Fetch recommended DID credentials
- Display the updated DID document to upload

#### 4. Activate the Account

```bash
atproto-did-web activate \
  --domain example.com \
  --handle user.example.com \
  --pds https://pds.example.com \
  --password temporary123
```

This activates your account after you've uploaded the updated DID document.

## Complete Workflow Example

```bash
# Step 1: Generate key
atproto-did-web generate-key --output private-key.txt

# Step 2: Create DID document
atproto-did-web create-did \
  --private-key $(cat private-key.txt) \
  --domain mysite.com \
  --handle me.mysite.com \
  --pds https://pds.mysite.com \
  --output did.json

# Step 3: Upload did.json to https://mysite.com/.well-known/did.json

# Step 4: Create account
atproto-did-web create-account \
  --private-key $(cat private-key.txt) \
  --domain mysite.com \
  --handle me.mysite.com \
  --pds https://pds.mysite.com \
  --email me@mysite.com \
  --password temp123 > updated-did.json

# Step 5: Upload updated DID document (extract JSON from output)

# Step 6: Activate account
atproto-did-web activate \
  --domain mysite.com \
  --handle me.mysite.com \
  --pds https://pds.mysite.com \
  --password temp123
```

## Development

### Build the CLI

```bash
npm run build:cli
```

### Run in development

```bash
npm run cli -- wizard
npm run cli -- generate-key --help
```

### Test the built CLI locally

```bash
npm link
atproto-did-web wizard
npm unlink atproto-did-web
```

## Publishing

To publish to npm:

1. Update version in `package.json`
2. Build the CLI: `npm run build:cli`
3. Publish: `npm publish`

Users can then install with:

```bash
npm install -g atproto-did-web
```

## Web Version

The original web-based version is still available. Run:

```bash
npm run dev
```

Then visit http://localhost:5173

## License

MIT
