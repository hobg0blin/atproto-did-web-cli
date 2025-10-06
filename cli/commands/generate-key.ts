import { Command } from "commander";
import { writeFile } from "fs/promises";
import chalk from "chalk";
import { generatePrivateKey, getPublicKeyFromPrivate } from "../../lib/core.js";

export function generateKeyCommand(program: Command) {
  program
    .command("generate-key")
    .description("Generate a new Secp256k1 private key")
    .option("-o, --output <file>", "Save private key to file")
    .option("--show-public", "Also display the public key DID")
    .action(async (options) => {
      try {
        const privateKey = await generatePrivateKey();

        console.log(chalk.green("✓ Private key generated successfully"));
        console.log(chalk.yellow("\nPrivate Key (keep this secret!):"));
        console.log(privateKey);

        if (options.showPublic) {
          const publicKey = await getPublicKeyFromPrivate(privateKey);
          console.log(chalk.yellow("\nPublic Key DID:"));
          console.log(publicKey);
        }

        if (options.output) {
          await writeFile(options.output, privateKey, "utf-8");
          console.log(chalk.green(`\n✓ Private key saved to: ${options.output}`));
        }

        console.log(chalk.gray("\n⚠️  Treat your private key like a password - never share it!"));
      } catch (error) {
        console.error(chalk.red("✗ Error generating key:"), error);
        process.exit(1);
      }
    });
}
