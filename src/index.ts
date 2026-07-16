#!/usr/bin/env node
/**
 * cypress-mcp — CLI entry point.
 *
 * Usage:
 *   cypress-mcp                          # stdio (default)
 *   cypress-mcp --port 8932             # HTTP/SSE server
 *   cypress-mcp --project /path/to/app  # specify project root
 *   cypress-mcp --browser firefox       # automation browser
 *   cypress-mcp --executable-path /usr/bin/chromium
 *   cypress-mcp --headed                # show automation browser
 */
import { parseArgs } from "node:util";
import { startStdio, startHttp } from "./server.js";
import type { CypressMcpConfig } from "./types.js";
import { VERSION } from "./version.js";

function printHelp(): void {
  console.log(`
cypress-mcp v${VERSION}
MCP server for Cypress — run tests, manage specs, and automate browsers with AI.

USAGE
  cypress-mcp [options]

OPTIONS
  --project <path>     Cypress project root (default: cwd)
  --port <number>      Start HTTP/SSE server on this port instead of stdio
  --browser <name>     Browser for automation tools: chromium|firefox|webkit (default: chromium)
  --executable-path <path>
                       System browser binary for automation tools (optional).
                       When omitted, Playwright's downloaded browser is used.
  --headed             Run automation browser in headed mode
  --help               Show this help
  --version            Show version

EXAMPLES
  # Use with Claude Desktop (stdio)
  cypress-mcp --project /path/to/my-app

  # Use a system Chromium instead of Playwright's cached browser
  cypress-mcp --project /path/to/my-app --executable-path /usr/bin/chromium

  # Use as HTTP server (e.g. VS Code, Cursor)
  cypress-mcp --port 8932 --project /path/to/my-app

MCP CLIENT CONFIG (stdio)
  {
    "mcpServers": {
      "cypress": {
        "command": "npx",
        "args": [
          "cypress-mcp",
          "--project", "/path/to/my-app",
          "--executable-path", "/usr/bin/chromium"
        ]
      }
    }
  }
`);
}

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      project: { type: "string", short: "p" },
      port: { type: "string" },
      browser: { type: "string", short: "b" },
      "executable-path": { type: "string" },
      headed: { type: "boolean" },
      help: { type: "boolean", short: "h" },
      version: { type: "boolean", short: "v" },
    },
    allowPositionals: false,
    strict: true,
  });

  if (values.help) {
    printHelp();
    process.exit(0);
  }

  if (values.version) {
    console.log(VERSION);
    process.exit(0);
  }

  const config: CypressMcpConfig = {
    projectPath: values.project,
    browser: (values.browser as CypressMcpConfig["browser"]) ?? "chromium",
    executablePath: values["executable-path"],
    headless: !values.headed,
    port: values.port ? parseInt(values.port, 10) : undefined,
  };

  if (config.port) {
    await startHttp(config);
  } else {
    await startStdio(config);
  }
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
