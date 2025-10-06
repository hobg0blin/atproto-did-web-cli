import { Command } from "commander";
import chalk from "chalk";
import {
  createAccount,
  getPublicKeyFromPrivate,
  getRecommendedDIDCredentials,
  getDIDFileLocation,
  setInsecureMode,
} from "../../lib/core.js";

export function createAccountCommand(program: Command) {
  program
    .command("create-account")
    .description("Create an ATProto account with did:web")
    .requiredOption("-k, --private-key <key>", "Private key (hex)")
    .requiredOption("-d, --domain <domain>", "Domain for did:web")
    .requiredOption("-h, --handle <handle>", "ATProto handle")
    .requiredOption("-p, --pds <url>", "PDS endpoint URL")
    .requiredOption("-e, --email <email>", "Email address")
    .requiredOption("-w, --password <password>", "Account password")
    .option("-i, --invite-code <code>", "Invite code (if required)")
    .option("--insecure", "Accept self-signed SSL certificates (use only for local development)")
    .action(async (options) => {
      try {
        const publicKey = await getPublicKeyFromPrivate(options.privateKey);

        if (options.insecure) {
          console.log(chalk.yellow("⚠️  WARNING: SSL certificate verification disabled!\n"));
          setInsecureMode(true);
        }

        console.log(chalk.blue("Creating account..."));

        const config = {
          domain: options.domain,
          handle: options.handle,
          pdsEndpoint: options.pds,
        };

        const credentials = {
          email: options.email,
          password: options.password,
          inviteCode: options.inviteCode,
        };

        const { accessJwt, refreshJwt } = await createAccount(
          config,
          credentials,
          options.privateKey,
          publicKey
        );

        console.log(chalk.green("✓ Account created successfully!"));
        console.log(chalk.yellow("\nAccess JWT:"), accessJwt);
        console.log(chalk.yellow("Refresh JWT:"), refreshJwt);

        console.log(chalk.blue("\nFetching recommended DID credentials..."));

        const updatedDIDDocument = await getRecommendedDIDCredentials(
          config,
          options.password
        );

        const didFileLocation = getDIDFileLocation(options.domain);

        console.log(chalk.green("✓ Retrieved recommended credentials"));
        console.log(chalk.yellow(`\n⚠️  IMPORTANT: Update your DID document at ${didFileLocation}`));
        console.log(chalk.yellow("\nUpdated DID Document:"));
        console.log(JSON.stringify(updatedDIDDocument, null, 2));

        console.log(
          chalk.gray(
            "\n💡 Next step: Upload the updated DID document, then run 'activate' command"
          )
        );
      } catch (error) {
        console.error(chalk.red("✗ Error creating account:"), error);
        process.exit(1);
      }
    });
}
