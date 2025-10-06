import { Command } from "commander";
import { writeFile } from "fs/promises";
import chalk from "chalk";
import {
  createDIDDocument,
  getPublicKeyFromPrivate,
  getDIDFileLocation,
  getDNSRecordInfo,
} from "../../lib/core.js";

export function createDidCommand(program: Command) {
  program
    .command("create-did")
    .description("Create a DID document for did:web")
    .requiredOption("-k, --private-key <key>", "Private key (hex)")
    .requiredOption("-d, --domain <domain>", "Domain for did:web")
    .requiredOption("-h, --handle <handle>", "ATProto handle")
    .requiredOption("-p, --pds <url>", "PDS endpoint URL")
    .option("-o, --output <file>", "Save DID document to file")
    .action(async (options) => {
      try {
        const publicKey = await getPublicKeyFromPrivate(options.privateKey);

        const didDocument = createDIDDocument(
          {
            domain: options.domain,
            handle: options.handle,
            pdsEndpoint: options.pds,
          },
          publicKey
        );

        const didFileLocation = getDIDFileLocation(options.domain);
        const dnsInfo = getDNSRecordInfo(options.handle, options.domain);

        console.log(chalk.green("✓ DID document created successfully"));
        console.log(chalk.yellow(`\nDID: did:web:${options.domain}`));
        console.log(chalk.yellow(`Upload to: ${didFileLocation}`));

        console.log(chalk.yellow("\nDID Document:"));
        console.log(JSON.stringify(didDocument, null, 2));

        console.log(chalk.yellow("\n📝 DNS TXT Record (if using custom domain handle):"));
        console.log(`  Host:  ${dnsInfo.host}`);
        console.log(`  Value: ${dnsInfo.value}`);

        if (options.output) {
          await writeFile(options.output, JSON.stringify(didDocument, null, 2), "utf-8");
          console.log(chalk.green(`\n✓ DID document saved to: ${options.output}`));
        }
      } catch (error) {
        console.error(chalk.red("✗ Error creating DID:"), error);
        process.exit(1);
      }
    });
}
