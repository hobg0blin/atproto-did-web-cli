import { Command } from "commander";
import chalk from "chalk";
import { activateAccount, validateDIDFile, getDIDFileLocation, setInsecureMode } from "../../lib/core.js";

export function activateCommand(program: Command) {
  program
    .command("activate")
    .description("Activate an ATProto account")
    .requiredOption("-d, --domain <domain>", "Domain for did:web")
    .requiredOption("-h, --handle <handle>", "ATProto handle")
    .requiredOption("-p, --pds <url>", "PDS endpoint URL")
    .requiredOption("-w, --password <password>", "Account password")
    .option("--skip-validation", "Skip DID file validation")
    .option("--insecure", "Accept self-signed SSL certificates (use only for local development)")
    .action(async (options) => {
      try {
        if (options.insecure) {
          console.log(chalk.yellow("⚠️  WARNING: SSL certificate verification disabled!\n"));
          setInsecureMode(true);
        }

        const config = {
          domain: options.domain,
          handle: options.handle,
          pdsEndpoint: options.pds,
        };

        if (!options.skipValidation) {
          console.log(chalk.blue("Validating DID file..."));
          const didFileLocation = getDIDFileLocation(options.domain);

          try {
            const response = await fetch(didFileLocation);
            if (!response.ok) {
              throw new Error(`Failed to fetch DID file: ${response.status} ${response.statusText}`);
            }
            console.log(chalk.green(`✓ DID file accessible at ${didFileLocation}`));
          } catch (error) {
            console.error(
              chalk.red(
                `✗ Could not validate DID file at ${didFileLocation}. Use --skip-validation to proceed anyway.`
              )
            );
            throw error;
          }
        }

        console.log(chalk.blue("Activating account..."));

        await activateAccount(config, options.password);

        console.log(chalk.green("✓ Account activated successfully!"));
        console.log(chalk.yellow(`\nDID: did:web:${options.domain}`));
        console.log(chalk.yellow(`Handle: ${options.handle}`));
        console.log(chalk.yellow(`PDS: ${options.pds}`));
        console.log(
          chalk.gray("\n🎉 Your account is now ready to use! Don't forget to change your password.")
        );
      } catch (error) {
        console.error(chalk.red("✗ Error activating account:"), error);
        process.exit(1);
      }
    });
}
