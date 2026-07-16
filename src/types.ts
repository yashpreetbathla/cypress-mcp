export interface CypressMcpConfig {
  /** Path to the Cypress project root. Defaults to cwd. */
  projectPath?: string;
  /** Browser to use for automation tools (not Cypress tests). Default: chromium */
  browser?: "chromium" | "firefox" | "webkit";
  /** System browser binary for automation tools. When unset, Playwright's downloaded browser is used. */
  executablePath?: string;
  /** Run browser headless. Default: true */
  headless?: boolean;
  /** HTTP port for SSE transport. If set, starts HTTP server instead of stdio. */
  port?: number;
  /** Cypress browser override for cypress_run */
  cypressBrowser?: string;
}

export interface ToolResult {
  content: Array<
    | { type: "text"; text: string }
    | { type: "image"; data: string; mimeType: string }
  >;
  isError?: boolean;
}

export interface CypressRunOptions {
  /** Spec file pattern (e.g. "cypress/e2e/login.cy.ts") */
  spec?: string;
  /** Browser to run tests in (e.g. "chrome", "firefox", "electron") */
  browser?: string;
  /** Run in headed mode */
  headed?: boolean;
  /** Cypress env variables */
  env?: Record<string, string>;
  /** Path to cypress config file */
  configFile?: string;
  /** Suppress output */
  quiet?: boolean;
  /** Working directory (Cypress project root) */
  projectPath?: string;
}

export interface CypressRunResult {
  status: "passed" | "failed" | "error" | "noTests";
  totalSuites: number;
  totalTests: number;
  totalPassed: number;
  totalFailed: number;
  totalPending: number;
  totalSkipped: number;
  totalDuration: number;
  runs: CypressSpecRun[];
  message?: string;
}

export interface CypressSpecRun {
  spec: string;
  stats: {
    suites: number;
    tests: number;
    passes: number;
    failures: number;
    pending: number;
    duration: number;
  };
  tests: CypressTestResult[];
  screenshots: string[];
  video?: string | null;
  error?: string | null;
}

export interface CypressTestResult {
  title: string[];
  fullTitle: string;
  state: "passed" | "failed" | "pending";
  duration?: number;
  error?: string;
}

export interface AccessibilityNode {
  role: string;
  name?: string;
  value?: string;
  description?: string;
  children?: AccessibilityNode[];
}
