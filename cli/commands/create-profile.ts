import { Command } from "commander";
import chalk from "chalk";
import { AtpAgent } from "@atproto/api";
import { setInsecureMode } from "../../lib/core.js";

export function createProfileCommand(program: Command) {
  program
    .command("create-profile")
    .description("Create a Bluesky profile for an existing account")
    .requiredOption("-d, --domain <domain>", "Domain for did:web")
    .requiredOption("-p, --pds <url>", "PDS endpoint URL")
    .requiredOption("-w, --password <password>", "Account password")
    .option("-n, --display-name <name>", "Display name for profile")
    .option("-b, --bio <text>", "Profile bio/description")
    .option("--insecure", "Accept self-signed SSL certificates (use only for local development)")
    .action(async (options) => {
      try {
        if (options.insecure) {
          console.log(chalk.yellow("⚠️  WARNING: SSL certificate verification disabled!\n"));
          setInsecureMode(true);
        }

        console.log(chalk.blue("Logging in..."));

        const agent = new AtpAgent({
          service: options.pds,
        });

        await agent.login({
          identifier: `did:web:${options.domain}`,
          password: options.password,
        });

        console.log(chalk.green("✓ Logged in successfully"));
        console.log(chalk.blue("Creating profile..."));

        const profile: any = {};

        if (options.displayName) {
          profile.displayName = options.displayName;
        }

        if (options.bio) {
          profile.description = options.bio;
        }

        // Create or update the profile record
        const result = await agent.com.atproto.repo.putRecord({
          repo: agent.session?.did!,
          collection: "app.bsky.actor.profile",
          rkey: "self",
          record: profile,
        });

        console.log(chalk.green("✓ Profile created successfully!"));
        console.log(chalk.yellow("\nProfile details:"));
        console.log("  DID:", agent.session?.did);
        console.log("  Record URI:", result.data.uri);
        console.log("  Display name:", options.displayName || "(not set)");
        console.log("  Bio:", options.bio || "(not set)");

        console.log(chalk.gray("\n💡 You can now view your profile in Bluesky!"));
      } catch (error) {
        console.error(chalk.red("✗ Error creating profile:"), error);
        process.exit(1);
      }
    });
}
