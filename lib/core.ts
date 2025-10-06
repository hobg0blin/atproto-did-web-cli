import { AtpAgent } from "@atproto/api";
import { Secp256k1Keypair } from "@atproto/crypto";
import * as ui8 from "uint8arrays";
import { Agent } from "undici";

export interface DIDWebConfig {
  domain: string;
  handle: string;
  pdsEndpoint: string;
}

export interface AccountCredentials {
  email: string;
  password: string;
  inviteCode?: string;
}

export interface AgentOptions {
  rejectUnauthorized?: boolean;
}

// Global undici agent for insecure mode
let globalAgent: Agent | undefined;

/**
 * Set whether to accept self-signed SSL certificates globally
 * WARNING: Only use for local development/testing!
 */
export function setInsecureMode(insecure: boolean) {
  if (insecure) {
    globalAgent = new Agent({
      connect: {
        rejectUnauthorized: false,
      },
    });
  } else {
    globalAgent = undefined;
  }
}

/**
 * Get the global fetch handler (with custom agent if insecure mode is enabled)
 */
function getGlobalFetch() {
  if (!globalAgent) {
    return undefined;
  }

  return (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    return fetch(input, {
      ...init,
      // @ts-ignore - dispatcher is valid in undici
      dispatcher: globalAgent,
    });
  };
}

export interface DIDDocument {
  "@context": string[];
  id: string;
  alsoKnownAs: string[];
  verificationMethod: Array<{
    id: string;
    type: string;
    controller: string;
    publicKeyMultibase: string;
  }>;
  service: Array<{
    id: string;
    type: string;
    serviceEndpoint: string;
  }>;
}

/**
 * Generate a new Secp256k1 keypair
 */
export async function generatePrivateKey(): Promise<string> {
  const keyPair = await Secp256k1Keypair.create({ exportable: true });
  const privateKeyBytes = await keyPair.export();
  return ui8.toString(privateKeyBytes, "hex");
}

/**
 * Import a private key and get the public DID
 */
export async function getPublicKeyFromPrivate(privateKeyHex: string): Promise<string> {
  const keyPair = await Secp256k1Keypair.import(privateKeyHex);
  return keyPair.did();
}

/**
 * Create a DID document for did:web
 */
export function createDIDDocument(
  config: DIDWebConfig,
  publicKey: string
): DIDDocument {
  const pdsHostname = new URL(config.pdsEndpoint).hostname;
  const publicKeyMultibase = publicKey.split(":")[2];

  return {
    "@context": [
      "https://www.w3.org/ns/did/v1",
      "https://w3id.org/security/multikey/v1",
      "https://w3id.org/security/suites/secp256k1-2019/v1",
    ],
    id: `did:web:${config.domain}`,
    alsoKnownAs: [`at://${config.handle}`],
    verificationMethod: [
      {
        id: `did:web:${config.domain}#atproto`,
        type: "Multikey",
        controller: `did:web:${config.domain}`,
        publicKeyMultibase,
      },
    ],
    service: [
      {
        id: "#atproto_pds",
        type: "AtprotoPersonalDataServer",
        serviceEndpoint: `https://${pdsHostname}`,
      },
    ],
  };
}

/**
 * Create a JWT for account creation
 */
export async function createAuthJWT(
  privateKeyHex: string,
  domain: string,
  pdsEndpoint: string
): Promise<string> {
  const header = JSON.stringify({
    alg: "ES256K",
    typ: "JWT",
  });
  const headerEncoded = ui8.toString(ui8.fromString(header), "base64url");

  const pdsHostname = new URL(pdsEndpoint).hostname;

  // The audience should be the PDS's DID (typically did:web based on hostname)
  const pdsAudience = `did:web:${pdsHostname}`;

  const payload = JSON.stringify({
    lxm: "com.atproto.server.createAccount",
    iss: `did:web:${domain}`,
    aud: pdsAudience,
    exp: Math.floor(Date.now() / 1000) + 180,
  });
  const payloadEncoded = ui8.toString(ui8.fromString(payload), "base64url");

  console.log('\n[DEBUG] JWT Creation:');
  console.log('  Header:', header);
  console.log('  Payload:', payload);
  console.log('  Issuer (iss):', `did:web:${domain}`);
  console.log('  Audience (aud):', pdsAudience);
  console.log('  PDS hostname:', pdsHostname);
  console.log('  Expires in:', '180 seconds (3 minutes)');

  const headerDotPayloadEncoded = `${headerEncoded}.${payloadEncoded}`;

  const keyPair = await Secp256k1Keypair.import(privateKeyHex);
  const signature = await keyPair.sign(ui8.fromString(headerDotPayloadEncoded));
  const signatureEncoded = ui8.toString(signature, "base64url");

  return `${headerDotPayloadEncoded}.${signatureEncoded}`;
}

/**
 * Create an ATProto account
 */
export async function createAccount(
  config: DIDWebConfig,
  credentials: AccountCredentials,
  privateKeyHex: string,
  publicKey: string,
  options?: AgentOptions
): Promise<{ accessJwt: string; refreshJwt: string }> {
  const token = await createAuthJWT(privateKeyHex, config.domain, config.pdsEndpoint);

  console.log('\n[DEBUG] Creating account request:');
  console.log('  PDS Endpoint:', config.pdsEndpoint);
  console.log('  DID:', `did:web:${config.domain}`);
  console.log('  Handle:', config.handle);
  console.log('  Email:', credentials.email);
  console.log('  Has invite code:', !!credentials.inviteCode);
  console.log('  Auth token (first 50 chars):', token.substring(0, 50) + '...');
  console.log('  Public key:', publicKey);
  console.log('  Recovery key:', publicKey.split(":")[2]);
  console.log('  Using insecure mode:', !!globalAgent);

  const agent = new AtpAgent({
    service: config.pdsEndpoint,
    fetch: getGlobalFetch(),
  });

  const requestData = {
    did: `did:web:${config.domain}`,
    handle: config.handle,
    email: credentials.email,
    password: credentials.password,
    recoveryKey: publicKey.split(":")[2],
    ...(credentials.inviteCode ? { inviteCode: credentials.inviteCode } : {}),
  };

  console.log('\n[DEBUG] Request payload:', JSON.stringify(requestData, null, 2));

  const response = await agent.com.atproto.server.createAccount(
    requestData,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  return {
    accessJwt: response.data.accessJwt,
    refreshJwt: response.data.refreshJwt,
  };
}

/**
 * Get recommended DID credentials from PDS
 */
export async function getRecommendedDIDCredentials(
  config: DIDWebConfig,
  password: string,
  options?: AgentOptions
): Promise<DIDDocument> {
  const agent = new AtpAgent({
    service: config.pdsEndpoint,
    fetch: getGlobalFetch(),
  });
  await agent.login({
    identifier: `did:web:${config.domain}`,
    password,
  });

  const response = await agent.com.atproto.identity.getRecommendedDidCredentials();

  console.log('\n[DEBUG] PDS recommended credentials response:', JSON.stringify(response.data, null, 2));

  if (!response.data.verificationMethods) {
    throw new Error("Verification methods not found.");
  }

  type VerificationMethods = {
    atproto: string;
  };

  const verificationMethods = response.data.verificationMethods as VerificationMethods;
  const pdsHostname = new URL(config.pdsEndpoint).hostname;

  console.log('[DEBUG] Building updated DID document with:');
  console.log('  PDS hostname:', pdsHostname);
  console.log('  Service endpoint will be:', `https://${pdsHostname}`);
  console.log('  Verification method (atproto):', verificationMethods.atproto);

  return {
    "@context": [
      "https://www.w3.org/ns/did/v1",
      "https://w3id.org/security/multikey/v1",
      "https://w3id.org/security/suites/secp256k1-2019/v1",
    ],
    id: `did:web:${config.domain}`,
    alsoKnownAs: [`at://${config.handle}`],
    verificationMethod: [
      {
        id: `did:web:${config.domain}#atproto`,
        type: "Multikey",
        controller: `did:web:${config.domain}`,
        publicKeyMultibase: verificationMethods.atproto.split(":")[2],
      },
    ],
    service: [
      {
        id: "#atproto_pds",
        type: "AtprotoPersonalDataServer",
        serviceEndpoint: `https://${pdsHostname}`,
      },
    ],
  };
}

/**
 * Activate an ATProto account
 */
export async function activateAccount(
  config: DIDWebConfig,
  password: string,
  options?: AgentOptions
): Promise<void> {
  const agent = new AtpAgent({
    service: config.pdsEndpoint,
    fetch: getGlobalFetch(),
  });
  await agent.login({
    identifier: `did:web:${config.domain}`,
    password,
  });

  const response = await agent.com.atproto.server.activateAccount();

  if (!response.success) {
    throw new Error("Could not activate account.");
  }
}

/**
 * Validate a DID file by fetching and comparing
 */
export async function validateDIDFile(
  didFileLocation: string,
  expectedDocument: DIDDocument
): Promise<boolean> {
  const response = await fetch(didFileLocation);
  const json = await response.json();
  return JSON.stringify(json) === JSON.stringify(expectedDocument);
}

/**
 * Get DID file location from domain
 */
export function getDIDFileLocation(domain: string): string {
  return `https://${domain}/.well-known/did.json`;
}

/**
 * Get DNS TXT record info for custom handle
 */
export function getDNSRecordInfo(handle: string, domain: string) {
  return {
    host: `_atproto.${handle}`,
    value: `did=did:web:${domain}`,
  };
}

