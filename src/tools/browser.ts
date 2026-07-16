/**
 * Browser automation tools — powered by Playwright-core.
 * These operate on an independent browser instance managed by cypress-mcp,
 * separate from the Cypress test runner browser.
 */
import { getPage, closeBrowser, getBrowserStatus, clearNavigationConsoleMessages, getConsoleMessages } from "../context.js";
import type { ConsoleLevel } from "../context.js";
import type { ToolResult } from "../types.js";

export const browserToolDefinitions = [
  {
    name: "cypress_navigate",
    description:
      "Navigate the browser to a URL. Launches a browser if one isn't open yet.",
    inputSchema: {
      type: "object",
      properties: {
        url: {
          type: "string",
          description: "URL to navigate to (include http:// or https://).",
        },
        waitUntil: {
          type: "string",
          enum: ["load", "domcontentloaded", "networkidle"],
          description: "When to consider navigation done. Default: 'load'.",
        },
        timeout: {
          type: "number",
          description: "Navigation timeout in milliseconds. Default: 30000.",
        },
      },
      required: ["url"],
    },
  },
  {
    name: "cypress_snapshot",
    description:
      "Get an accessibility snapshot of the current page — shows the full ARIA tree (roles, names, values). Useful for understanding page structure without a screenshot.",
    inputSchema: {
      type: "object",
      properties: {
        selector: {
          type: "string",
          description:
            "CSS selector to snapshot a specific element. Defaults to full page.",
        },
      },
    },
  },
  {
    name: "cypress_screenshot",
    description: "Take a screenshot of the current browser page.",
    inputSchema: {
      type: "object",
      properties: {
        selector: {
          type: "string",
          description:
            "CSS selector to screenshot a specific element. Defaults to full page.",
        },
        fullPage: {
          type: "boolean",
          description: "Capture the full scrollable page. Default: false.",
        },
      },
    },
  },
  {
    name: "cypress_click",
    description: "Click an element on the current page.",
    inputSchema: {
      type: "object",
      properties: {
        selector: {
          type: "string",
          description: "CSS selector to identify the element.",
        },
        text: {
          type: "string",
          description: "Click element by visible text content.",
        },
        timeout: {
          type: "number",
          description: "Timeout in ms to wait for element. Default: 5000.",
        },
      },
    },
  },
  {
    name: "cypress_type",
    description: "Type text into an input or textarea element.",
    inputSchema: {
      type: "object",
      properties: {
        selector: {
          type: "string",
          description: "CSS selector for the input element.",
        },
        text: {
          type: "string",
          description: "Text to type.",
        },
        clear: {
          type: "boolean",
          description: "Clear the field before typing. Default: true.",
        },
        timeout: {
          type: "number",
          description: "Timeout in ms to wait for element. Default: 5000.",
        },
      },
      required: ["text"],
    },
  },
  {
    name: "cypress_evaluate",
    description:
      "Execute JavaScript in the browser page and return the result.",
    inputSchema: {
      type: "object",
      properties: {
        expression: {
          type: "string",
          description: "JavaScript expression to evaluate.",
        },
      },
      required: ["expression"],
    },
  },
  {
    name: "cypress_get_url",
    description: "Get the current URL of the browser page.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "cypress_wait_for",
    description: "Wait for an element or text to appear on the page.",
    inputSchema: {
      type: "object",
      properties: {
        selector: {
          type: "string",
          description: "CSS selector to wait for.",
        },
        text: {
          type: "string",
          description: "Text content to wait for anywhere on the page.",
        },
        timeout: {
          type: "number",
          description: "Timeout in ms. Default: 10000.",
        },
        state: {
          type: "string",
          enum: ["visible", "hidden", "attached", "detached"],
          description: "Expected state of the element. Default: 'visible'.",
        },
      },
    },
  },
  {
    name: "cypress_close_browser",
    description: "Close the automation browser instance.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "cypress_console",
    description:
      "Return console messages from the automation browser. By default returns messages since the last navigation; set all=true for the full session.",
    inputSchema: {
      type: "object",
      properties: {
        level: {
          type: "string",
          enum: ["error", "warning", "info", "debug"],
          description:
            "Minimum severity to include (each level includes more severe levels). Default: info.",
        },
        all: {
          type: "boolean",
          description:
            "Return all console messages since the browser session started. Default: false (since last navigation).",
        },
      },
    },
  },
];

export async function handleNavigate(
  args: Record<string, unknown>
): Promise<ToolResult> {
  try {
    const page = await getPage();
    const url = args.url as string;
    const waitUntil =
      (args.waitUntil as "load" | "domcontentloaded" | "networkidle") ??
      "load";
    const timeout = (args.timeout as number) ?? 30000;

    clearNavigationConsoleMessages();
    await page.goto(url, { waitUntil, timeout });
    const title = await page.title();

    return {
      content: [
        { type: "text", text: `Navigated to: ${url}\nPage title: ${title}` },
      ],
    };
  } catch (err) {
    return {
      content: [{ type: "text", text: `Navigation failed: ${String(err)}` }],
      isError: true,
    };
  }
}

export async function handleSnapshot(
  args: Record<string, unknown>
): Promise<ToolResult> {
  try {
    const page = await getPage();

    // ariaSnapshot() returns a YAML-like ARIA tree string (Playwright >= 1.46)
    const target = args.selector
      ? page.locator(args.selector as string)
      : page.locator("body");

    const snapshot = await target.ariaSnapshot();
    const url = page.url();
    const title = await page.title();

    return {
      content: [
        {
          type: "text",
          text: `Page: ${title}\nURL: ${url}\n\nAccessibility Snapshot:\n${snapshot}`,
        },
      ],
    };
  } catch (err) {
    return {
      content: [{ type: "text", text: `Snapshot failed: ${String(err)}` }],
      isError: true,
    };
  }
}

export async function handleScreenshot(
  args: Record<string, unknown>
): Promise<ToolResult> {
  try {
    const page = await getPage();
    let buffer: Buffer;

    if (args.selector) {
      buffer = await page
        .locator(args.selector as string)
        .screenshot({ type: "png" });
    } else {
      buffer = await page.screenshot({
        type: "png",
        fullPage: (args.fullPage as boolean) ?? false,
      });
    }

    const base64 = buffer.toString("base64");
    const url = page.url();
    const title = await page.title();

    return {
      content: [
        { type: "text", text: `Screenshot of: ${title} (${url})` },
        { type: "image", data: base64, mimeType: "image/png" },
      ],
    };
  } catch (err) {
    return {
      content: [{ type: "text", text: `Screenshot failed: ${String(err)}` }],
      isError: true,
    };
  }
}

export async function handleClick(
  args: Record<string, unknown>
): Promise<ToolResult> {
  try {
    const page = await getPage();
    const timeout = (args.timeout as number) ?? 5000;

    if (args.text) {
      await page.getByText(args.text as string).click({ timeout });
      return {
        content: [
          { type: "text", text: `Clicked element with text: "${args.text}"` },
        ],
      };
    }

    if (args.selector) {
      await page.locator(args.selector as string).click({ timeout });
      return {
        content: [{ type: "text", text: `Clicked: ${args.selector}` }],
      };
    }

    return {
      content: [
        { type: "text", text: "Must provide either 'selector' or 'text'." },
      ],
      isError: true,
    };
  } catch (err) {
    return {
      content: [{ type: "text", text: `Click failed: ${String(err)}` }],
      isError: true,
    };
  }
}

export async function handleType(
  args: Record<string, unknown>
): Promise<ToolResult> {
  try {
    const page = await getPage();
    const text = args.text as string;
    const timeout = (args.timeout as number) ?? 5000;
    const shouldClear = (args.clear as boolean) ?? true;

    const locator = args.selector
      ? page.locator(args.selector as string)
      : page.locator("input:visible, textarea:visible").first();

    if (shouldClear) await locator.clear({ timeout });
    await locator.pressSequentially(text, { timeout });

    return {
      content: [
        {
          type: "text",
          text: `Typed "${text}" into ${args.selector ?? "focused input"}`,
        },
      ],
    };
  } catch (err) {
    return {
      content: [{ type: "text", text: `Type failed: ${String(err)}` }],
      isError: true,
    };
  }
}

export async function handleEvaluate(
  args: Record<string, unknown>
): Promise<ToolResult> {
  try {
    const page = await getPage();
    const result = await page.evaluate(args.expression as string);
    return {
      content: [
        { type: "text", text: `Result: ${JSON.stringify(result, null, 2)}` },
      ],
    };
  } catch (err) {
    return {
      content: [{ type: "text", text: `Evaluate failed: ${String(err)}` }],
      isError: true,
    };
  }
}

export async function handleGetUrl(): Promise<ToolResult> {
  const status = getBrowserStatus();
  if (!status.connected) {
    return { content: [{ type: "text", text: "No browser open." }] };
  }
  return {
    content: [{ type: "text", text: `Current URL: ${status.url ?? "about:blank"}` }],
  };
}

export async function handleWaitFor(
  args: Record<string, unknown>
): Promise<ToolResult> {
  try {
    const page = await getPage();
    const timeout = (args.timeout as number) ?? 10000;

    if (args.text) {
      await page
        .getByText(args.text as string)
        .waitFor({ state: "visible", timeout });
      return {
        content: [{ type: "text", text: `Text "${args.text}" is visible.` }],
      };
    }

    if (args.selector) {
      const state =
        (args.state as "visible" | "hidden" | "attached" | "detached") ??
        "visible";
      await page
        .locator(args.selector as string)
        .waitFor({ state, timeout });
      return {
        content: [
          {
            type: "text",
            text: `Element "${args.selector}" is ${state}.`,
          },
        ],
      };
    }

    return {
      content: [{ type: "text", text: "Must provide 'selector' or 'text'." }],
      isError: true,
    };
  } catch (err) {
    return {
      content: [{ type: "text", text: `Wait failed: ${String(err)}` }],
      isError: true,
    };
  }
}

export async function handleCloseBrowser(): Promise<ToolResult> {
  await closeBrowser();
  return { content: [{ type: "text", text: "Browser closed." }] };
}

export async function handleConsole(
  args: Record<string, unknown>
): Promise<ToolResult> {
  const level = (args.level as ConsoleLevel | undefined) ?? "info";
  const all = args.all === true;
  const messages = getConsoleMessages({ level, all });

  if (messages.length === 0) {
    return {
      content: [
        {
          type: "text",
          text: all
            ? "No console messages in this session."
            : "No console messages since the last navigation.",
        },
      ],
    };
  }

  const lines = messages.map((m) => {
    const loc = m.location ? ` @ ${m.location}` : "";
    return `[${m.type.toUpperCase()}] ${m.text}${loc}`;
  });

  return {
    content: [
      {
        type: "text",
        text: `Total messages: ${messages.length}\n\n${lines.join("\n")}`,
      },
    ],
  };
}
