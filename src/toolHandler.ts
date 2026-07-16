/**
 * Central dispatcher: routes CallTool requests to the correct handler.
 */
import {
  handleListSpecs,
  handleReadSpec,
  handleWriteSpec,
  handleGetConfig,
} from "./tools/specs.js";
import { handleRun, handleOpen, handleGetLastRun } from "./tools/runner.js";
import {
  handleNavigate,
  handleSnapshot,
  handleScreenshot,
  handleClick,
  handleType,
  handleEvaluate,
  handleGetUrl,
  handleWaitFor,
  handleCloseBrowser,
  handleConsole,
} from "./tools/browser.js";
import type { ToolResult } from "./types.js";

export async function handleToolCall(
  name: string,
  args: Record<string, unknown>
): Promise<ToolResult> {
  switch (name) {
    // Spec / file tools
    case "cypress_list_specs":
      return handleListSpecs(args);
    case "cypress_read_spec":
      return handleReadSpec(args);
    case "cypress_write_spec":
      return handleWriteSpec(args);
    case "cypress_get_config":
      return handleGetConfig(args);

    // Test runner tools
    case "cypress_run":
      return handleRun(args);
    case "cypress_open":
      return handleOpen(args);
    case "cypress_get_last_run":
      return handleGetLastRun(args);

    // Browser automation tools
    case "cypress_navigate":
      return handleNavigate(args);
    case "cypress_snapshot":
      return handleSnapshot(args);
    case "cypress_screenshot":
      return handleScreenshot(args);
    case "cypress_click":
      return handleClick(args);
    case "cypress_type":
      return handleType(args);
    case "cypress_evaluate":
      return handleEvaluate(args);
    case "cypress_get_url":
      return handleGetUrl();
    case "cypress_wait_for":
      return handleWaitFor(args);
    case "cypress_close_browser":
      return handleCloseBrowser();
    case "cypress_console":
      return handleConsole(args);

    default:
      return {
        content: [{ type: "text", text: `Unknown tool: ${name}` }],
        isError: true,
      };
  }
}
