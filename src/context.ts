/**
 * Browser context singleton for automation tools.
 * Uses playwright-core to manage a long-lived browser instance.
 */
import { chromium, firefox, webkit, Browser, BrowserContext, Page } from "playwright-core";
import type { CypressMcpConfig } from "./types.js";

let browser: Browser | null = null;
let context: BrowserContext | null = null;
let page: Page | null = null;
/** Headless flag used for the currently launched browser process. */
let launchedHeadless: boolean | null = null;

let currentConfig: CypressMcpConfig = {};

export function setConfig(config: CypressMcpConfig): void {
  currentConfig = config;
}

export function getHeadless(): boolean {
  return currentConfig.headless ?? true;
}

/**
 * Updates the default headless setting. Does not relaunch an open browser;
 * pass headed to getPage / navigate to apply immediately.
 */
export function setHeadless(headless: boolean): void {
  currentConfig = { ...currentConfig, headless };
}

async function launchBrowser(headless: boolean): Promise<Browser> {
  const browserType = currentConfig.browser ?? "chromium";

  switch (browserType) {
    case "firefox":
      return firefox.launch({ headless });
    case "webkit":
      return webkit.launch({ headless });
    default:
      return chromium.launch({ headless });
  }
}

export interface GetPageOptions {
  /** When set, relaunch if the open browser uses a different headless mode. */
  headed?: boolean;
}

export async function getPage(options: GetPageOptions = {}): Promise<Page> {
  const wantHeadless =
    options.headed !== undefined ? !options.headed : getHeadless();

  if (options.headed !== undefined) {
    setHeadless(wantHeadless);
  }

  const needsRelaunch =
    browser !== null &&
    browser.isConnected() &&
    launchedHeadless !== null &&
    launchedHeadless !== wantHeadless;

  if (needsRelaunch) {
    await closeBrowser();
  }

  if (page && !page.isClosed()) {
    return page;
  }

  if (!browser || !browser.isConnected()) {
    browser = await launchBrowser(wantHeadless);
    launchedHeadless = wantHeadless;
  }

  if (!context) {
    context = await browser.newContext({
      viewport: { width: 1280, height: 720 },
    });
  }

  page = await context.newPage();
  return page;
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
    launchedHeadless = null;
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
