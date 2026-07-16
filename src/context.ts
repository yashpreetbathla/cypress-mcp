/**
 * Browser context singleton for automation tools.
 * Uses playwright-core to manage a long-lived browser instance.
 */
import { chromium, firefox, webkit, Browser, BrowserContext, Page } from "playwright-core";
import type { CypressMcpConfig } from "./types.js";

let browser: Browser | null = null;
let context: BrowserContext | null = null;
let page: Page | null = null;

let currentConfig: CypressMcpConfig = {};

export function setConfig(config: CypressMcpConfig): void {
  currentConfig = config;
}

async function launchBrowser(): Promise<Browser> {
  const browserType = currentConfig.browser ?? "chromium";
  const headless = currentConfig.headless ?? true;
  const launchOptions = {
    headless,
    ...(currentConfig.executablePath
      ? { executablePath: currentConfig.executablePath }
      : {}),
  };

  switch (browserType) {
    case "firefox":
      return firefox.launch(launchOptions);
    case "webkit":
      return webkit.launch(launchOptions);
    default:
      return chromium.launch(launchOptions);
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
