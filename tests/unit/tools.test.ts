/**
 * Tests verifying the tool definitions (names, schemas, required fields).
 */
import { describe, it, expect } from "vitest";
import { allTools } from "../../src/tools/index.js";

const EXPECTED_TOOLS = [
  // Spec tools
  "cypress_list_specs",
  "cypress_read_spec",
  "cypress_write_spec",
  "cypress_get_config",
  // Runner tools
  "cypress_run",
  "cypress_open",
  "cypress_get_last_run",
  // Browser tools
  "cypress_navigate",
  "cypress_snapshot",
  "cypress_screenshot",
  "cypress_click",
  "cypress_type",
  "cypress_evaluate",
  "cypress_get_url",
  "cypress_wait_for",
  "cypress_close_browser",
];

describe("Tool definitions", () => {
  it("exports all expected tools", () => {
    const names = new Set(allTools.map((t) => t.name));
    for (const expected of EXPECTED_TOOLS) {
      expect(names.has(expected), `Missing tool: ${expected}`).toBe(true);
    }
  });

  it("has no duplicate tool names", () => {
    const names = allTools.map((t) => t.name);
    const unique = new Set(names);
    expect(unique.size).toBe(names.length);
  });

  it("every tool has a name, description, and inputSchema", () => {
    for (const tool of allTools) {
      expect(tool.name, "missing name").toBeTruthy();
      expect(tool.description, `${tool.name} missing description`).toBeTruthy();
      expect(tool.inputSchema, `${tool.name} missing inputSchema`).toBeTruthy();
      expect(tool.inputSchema.type).toBe("object");
      expect(tool.inputSchema.properties).toBeDefined();
    }
  });

  it("cypress_write_spec requires filePath and content", () => {
    const tool = allTools.find((t) => t.name === "cypress_write_spec")!;
    expect(tool.inputSchema.required).toContain("filePath");
    expect(tool.inputSchema.required).toContain("content");
  });

  it("cypress_navigate requires url", () => {
    const tool = allTools.find((t) => t.name === "cypress_navigate")!;
    expect(tool.inputSchema.required).toContain("url");
  });

  it("cypress_navigate exposes optional headed flag", () => {
    const tool = allTools.find((t) => t.name === "cypress_navigate")!;
    expect(tool.inputSchema.properties.headed).toBeDefined();
    expect(tool.inputSchema.properties.headed.type).toBe("boolean");
  });

  it("cypress_evaluate requires expression", () => {
    const tool = allTools.find((t) => t.name === "cypress_evaluate")!;
    expect(tool.inputSchema.required).toContain("expression");
  });

  it("cypress_read_spec requires filePath", () => {
    const tool = allTools.find((t) => t.name === "cypress_read_spec")!;
    expect(tool.inputSchema.required).toContain("filePath");
  });

  it("total tool count matches expected", () => {
    expect(allTools).toHaveLength(EXPECTED_TOOLS.length);
  });
});
