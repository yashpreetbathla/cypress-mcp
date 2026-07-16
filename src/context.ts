/**
 * Browser context singleton for automation tools.
 * Uses playwright-core to manage a long-lived browser instance.
 */
import {
  chromium,
  firefox,
  webkit,
  Browser,
  BrowserContext,
  Page,
  ConsoleMessage,
} from "playwright-core";
import type { CypressMcpConfig } from "./types.js";

export type ConsoleLevel = "error" | "warning" | "info" | "debug";

export interface CapturedConsoleMessage {
  type: string;
  text: string;
  location?: string;
}

let browser: Browser | null = null;
let context: BrowserContext | null = null;
let page: Page | null = null;

let currentConfig: CypressMcpConfig = {};

/** All console messages for the current browser session. */
const sessionConsoleMessages: CapturedConsoleMessage[] = [];
/** Messages since the last navigation (cleared on each goto). */
let navigationConsoleMessages: CapturedConsoleMessage[] = [];

const LEVEL_RANK: Record<ConsoleLevel, number> = {
  error: 0,
  warning: 1,
  info: 2,
  debug: 3,
};

function mapConsoleTypeToLevel(type: string): ConsoleLevel {
  switch (type) {
    case "error":
      return "error";
    case "warning":
      return "warning";
    case "debug":
      return "debug";
    default:
      return "info";
  }
}

function captureConsoleMessage(msg: ConsoleMessage): void {
  const entry: CapturedConsoleMessage = {
    type: msg.type(),
    text: msg.text(),
  };
  const loc = msg.location();
  if (loc.url) {
    entry.location = `${loc.url}:${loc.lineNumber ?? 0}`;
  }
  sessionConsoleMessages.push(entry);
  navigationConsoleMessages.push(entry);
}

export function setConfig(config: CypressMcpConfig): void {
  currentConfig = config;
}

async function launchBrowser(): Promise<Browser> {
  const browserType = currentConfig.browser ?? "chromium";
  const headless = currentConfig.headless ?? true;

  switch (browserType) {
    case "firefox":
      return firefox.launch({ headless });
    case "webkit":
      return webkit.launch({ headless });
    default:
      return chromium.launch({ headless });
  }
}

export async function getPage(): Promise<Page> {
  if (page && !page.isClosed()) {
    return page;
  }

  if (!browser || !browser.isConnected()) {
    browser = await launchBrowser();
  }

  if (!context) {
    context = await browser.newContext({
      viewport: { width: 1280, height: 720 },
    });
  }

  page = await context.newPage();
  page.on("console", captureConsoleMessage);
  return page;
}

/** Clear the per-navigation console buffer (call before/after goto). */
export function clearNavigationConsoleMessages(): void {
  navigationConsoleMessages = [];
}

export function getConsoleMessages(options: {
  level?: ConsoleLevel;
  all?: boolean;
}): CapturedConsoleMessage[] {
  const level = options.level ?? "info";
  const source = options.all ? sessionConsoleMessages : navigationConsoleMessages;
  const maxRank = LEVEL_RANK[level];
  return source.filter(
    (m) => LEVEL_RANK[mapConsoleTypeToLevel(m.type)] <= maxRank
  );
}

export async function getCurrentPage(): Promise<Page | null> {
  if (page && !page.isClosed()) return page;
  return null;
}

export async function closeBrowser(): Promise<void> {
  try {
    await page?.close();
    await context?.close();
    await browser?.close();
  } catch {
    // ignore cleanup errors
  } finally {
    page = null;
    context = null;
    browser = null;
    sessionConsoleMessages.length = 0;
    navigationConsoleMessages = [];
  }
}

export function getBrowserStatus(): {
  connected: boolean;
  url?: string;
} {
  if (!browser || !browser.isConnected()) {
    return { connected: false };
  }
  return {
    connected: true,
    url: page?.url(),
  };
}
