import { Command } from "commander";
import { input, confirm, password } from "@inquirer/prompts";
import chalk from "chalk";
import {
  generatePrivateKey,
  getPublicKeyFromPrivate,
  createDIDDocument,
  getDIDFileLocation,
  getDNSRecordInfo,
  createAccount,
  getRecommendedDIDCredentials,
  activateAccount,
  setInsecureMode,
} from "../../lib/core.js";

export function wizardCommand(program: Command) {
  program
    .command("wizard")
    .description("Interactive wizard for creating a did:web account")
    .option("--insecure", "Accept self-signed SSL certificates (use only for local development)")
    .action(async (options) => {
      try {
        console.log(chalk.blue.bold("\n🧙 ATProto did:web Account Creation Wizard\n"));

        if (options.insecure) {
          console.log(chalk.yellow("⚠️  WARNING: SSL certificate verification disabled!"));
          console.log(chalk.gray("Only use this for local development/testing.\n"));
          setInsecureMode(true);
        }

        // Step 1: Private Key
        console.log(chalk.cyan("Step 1: Private Key"));
        const hasKey = await confirm({
          message: "Do you already have a private key?",
          default: false,
        });

        let privateKeyHex: string;
        if (hasKey) {
          privateKeyHex = await input({
            message: "Enter your private key (hex):",
            validate: (value) => {
              if (!value || value.length < 32) return "Invalid private key";
              return true;
            },
          });
        } else {
          privateKeyHex = await generatePrivateKey();
          console.log(chalk.green("✓ Generated new private key"));
          console.log(chalk.yellow("Private Key:"), privateKeyHex);
          console.log(chalk.gray("⚠️  Save this key securely - you'll need it to manage your account!\n"));
        }

        const publicKey = await getPublicKeyFromPrivate(privateKeyHex);

        // Step 2: Identity
        console.log(chalk.cyan("\nStep 2: Identity"));
        const domain = await input({
          message: "Domain (for did:web):",
          default: "example.com",
        });

        const handle = await input({
          message: "Handle:",
          default: `user.${domain}`,
        });

        const pdsEndpoint = await input({
          message: "PDS Endpoint:",
          default: `https://pds.${domain}`,
        });

        // Step 3: DID Document
        console.log(chalk.cyan("\nStep 3: DID Document"));
        const config = { domain, handle, pdsEndpoint };
        const didDocument = createDIDDocument(config, publicKey);
        const didFileLocation = getDIDFileLocation(domain);
        const dnsInfo = getDNSRecordInfo(handle, domain);

        console.log(chalk.yellow("\nDID Document to upload:"));
        console.log(JSON.stringify(didDocument, null, 2));
        console.log(chalk.yellow(`\n📍 Upload to: ${didFileLocation}`));

        console.log(chalk.yellow("\n📝 DNS TXT Record (if using custom domain handle):"));
        console.log(`  Host:  ${dnsInfo.host}`);
        console.log(`  Value: ${dnsInfo.value}`);

        const didUploaded = await confirm({
          message: "Have you uploaded the DID document?",
          default: false,
        });

        if (!didUploaded) {
          console.log(
            chalk.yellow(
              "\n⏸️  Please upload the DID document and run the wizard again when ready."
            )
          );
          return;
        }

        // Step 4: Create Account
        console.log(chalk.cyan("\nStep 4: Create Account"));
        const email = await input({
          message: "Email:",
        });

        const accountPassword = await password({
          message: "Password (temporary, you can change it later):",
        });

        const needsInvite = await confirm({
          message: "Does your PDS require an invite code?",
          default: false,
        });

        let inviteCode: string | undefined;
        if (needsInvite) {
          inviteCode = await input({
            message: "Invite code:",
          });
        }

        console.log(chalk.blue("\nCreating account..."));

        const credentials = { email, password: accountPassword, inviteCode };
        await createAccount(config, credentials, privateKeyHex, publicKey);

        console.log(chalk.green("✓ Account created!"));

        // Step 5: Updated DID Document
        console.log(chalk.cyan("\nStep 5: Updated DID Document"));
        console.log(chalk.blue("Fetching recommended DID credentials..."));

        const updatedDIDDocument = await getRecommendedDIDCredentials(config, accountPassword);

        console.log(chalk.yellow("\nUpdated DID Document:"));
        console.log(JSON.stringify(updatedDIDDocument, null, 2));
        console.log(chalk.yellow(`\n📍 Upload to: ${didFileLocation} (replace the previous one)`));

        const updatedDidUploaded = await confirm({
          message: "Have you uploaded the updated DID document?",
          default: false,
        });

        if (!updatedDidUploaded) {
          console.log(
            chalk.yellow(
              "\n⏸️  Please upload the updated DID document and use the 'activate' command when ready."
            )
          );
          return;
        }

        // Step 6: Activate
        console.log(chalk.cyan("\nStep 6: Activate Account"));
        console.log(chalk.blue("Activating account..."));

        await activateAccount(config, accountPassword);

        console.log(chalk.green.bold("\n🎉 Success! Your account is now active!"));
        console.log(chalk.yellow(`\nDID: did:web:${domain}`));
        console.log(chalk.yellow(`Handle: ${handle}`));
        console.log(chalk.yellow(`PDS: ${pdsEndpoint}`));
        console.log(
          chalk.gray("\n💡 Don't forget to change your password after first login!")
        );
      } catch (error) {
        console.error(chalk.red("\n✗ Error:"), error);
        process.exit(1);
      }
    });
}
