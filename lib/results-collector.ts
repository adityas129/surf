/**
 * Results Collector - Captures and manages test execution results
 *
 * This module handles:
 * - Screenshot capture with configurable quality and format
 * - Test execution log generation with timestamps
 * - Structured result file creation (JSON, HTML reports)
 * - Result aggregation across multiple test runs
 * - Querying and filtering past test results
 */

import * as fs from "fs";
import * as path from "path";
import { logDebug, logError, logInfo, logWarning } from "@/lib/logger";
import {
  TestResult,
  StepResult,
  TestRunSummary,
  TestStatus,
} from "@/lib/test-runner";

// ============================================================================
// Types
// ============================================================================

export interface ScreenshotOptions {
  /** Image format: "png" | "jpeg" | "webp" (default: "png") */
  format?: "png" | "jpeg" | "webp";
  /** Quality for jpeg/webp (1-100, default: 80) */
  quality?: number;
  /** Max width in pixels (default: no limit) */
  maxWidth?: number;
  /** Max height in pixels (default: no limit) */
  maxHeight?: number;
  /** Include timestamp overlay (default: false) */
  includeTimestamp?: boolean;
}

export interface ResultsCollectorOptions {
  /** Base directory for results (default: "./results") */
  resultsDir?: string;
  /** Screenshot options */
  screenshotOptions?: ScreenshotOptions;
  /** Generate HTML report (default: true) */
  generateHtmlReport?: boolean;
  /** Keep raw screenshots as separate files (default: true) */
  keepScreenshotFiles?: boolean;
  /** Max results to keep before cleanup (default: 100) */
  maxResultsToKeep?: number;
  /** Include detailed logs in report (default: true) */
  includeDetailedLogs?: boolean;
}

export interface ExecutionLog {
  timestamp: Date;
  level: "info" | "warn" | "error" | "debug";
  module: string;
  message: string;
  metadata?: Record<string, unknown>;
}

export interface TestArtifact {
  type: "screenshot" | "log" | "video" | "trace" | "report";
  path: string;
  size: number;
  timestamp: Date;
  stepId?: string;
  description?: string;
}

export interface ResultMetadata {
  runId: string;
  testId: string;
  flowId: string;
  timestamp: string;
  status: TestStatus;
  duration_ms: number;
  stepsTotal: number;
  stepsPassed: number;
  stepsFailed: number;
  artifactCount: number;
}

export interface QueryOptions {
  /** Filter by flow ID */
  flowId?: string;
  /** Filter by status */
  status?: TestStatus | TestStatus[];
  /** Filter by date range (start) */
  startDate?: Date;
  /** Filter by date range (end) */
  endDate?: Date;
  /** Filter by persona */
  persona?: string;
  /** Filter by network */
  network?: string;
  /** Limit number of results */
  limit?: number;
  /** Offset for pagination */
  offset?: number;
  /** Sort by field */
  sortBy?: "timestamp" | "duration" | "status";
  /** Sort order */
  sortOrder?: "asc" | "desc";
}

export interface AggregatedStats {
  totalRuns: number;
  totalPassed: number;
  totalFailed: number;
  totalErrors: number;
  averageDuration_ms: number;
  passRate: number;
  failRate: number;
  byFlow: Record<string, { passed: number; failed: number; avgDuration: number }>;
  byNetwork: Record<string, { passed: number; failed: number }>;
  byPersona: Record<string, { passed: number; failed: number }>;
  recentFailures: ResultMetadata[];
  timeRange: { start: Date; end: Date } | null;
}

// ============================================================================
// Results Collector Class
// ============================================================================

export class ResultsCollector {
  private options: Required<ResultsCollectorOptions>;
  private executionLogs: ExecutionLog[] = [];
  private artifacts: TestArtifact[] = [];
  private currentRunId: string | null = null;
  private currentTestId: string | null = null;

  constructor(options: ResultsCollectorOptions = {}) {
    this.options = {
      resultsDir: options.resultsDir ?? path.join(process.cwd(), "results"),
      screenshotOptions: {
        format: options.screenshotOptions?.format ?? "png",
        quality: options.screenshotOptions?.quality ?? 80,
        maxWidth: options.screenshotOptions?.maxWidth,
        maxHeight: options.screenshotOptions?.maxHeight,
        includeTimestamp: options.screenshotOptions?.includeTimestamp ?? false,
      },
      generateHtmlReport: options.generateHtmlReport ?? true,
      keepScreenshotFiles: options.keepScreenshotFiles ?? true,
      maxResultsToKeep: options.maxResultsToKeep ?? 100,
      includeDetailedLogs: options.includeDetailedLogs ?? true,
    };

    this.ensureResultsDir();
  }

  /**
   * Ensure results directory exists
   */
  private ensureResultsDir(): void {
    if (!fs.existsSync(this.options.resultsDir)) {
      fs.mkdirSync(this.options.resultsDir, { recursive: true });
    }
  }

  /**
   * Start collecting results for a new test run
   */
  startRun(runId: string): void {
    this.currentRunId = runId;
    this.executionLogs = [];
    this.artifacts = [];
    logInfo("ResultsCollector", `Started collecting results for run: ${runId}`);
  }

  /**
   * Start collecting results for a new test
   */
  startTest(testId: string): void {
    this.currentTestId = testId;
    this.addLog("info", "ResultsCollector", `Started test: ${testId}`);
  }

  /**
   * Add a log entry
   */
  addLog(
    level: ExecutionLog["level"],
    module: string,
    message: string,
    metadata?: Record<string, unknown>
  ): void {
    this.executionLogs.push({
      timestamp: new Date(),
      level,
      module,
      message,
      metadata,
    });
  }

  /**
   * Capture and save a screenshot
   */
  async captureScreenshot(
    screenshotData: Buffer | string,
    stepId: string,
    description?: string
  ): Promise<TestArtifact> {
    const timestamp = new Date();
    const format = this.options.screenshotOptions.format;
    const filename = `${stepId}-${timestamp.getTime()}.${format}`;

    // Convert to Buffer if string (base64)
    const buffer =
      typeof screenshotData === "string"
        ? Buffer.from(screenshotData, "base64")
        : screenshotData;

    // Process screenshot if needed (resize, format conversion)
    const processedBuffer = await this.processScreenshot(buffer);

    // Create artifact entry
    const artifact: TestArtifact = {
      type: "screenshot",
      path: filename,
      size: processedBuffer.length,
      timestamp,
      stepId,
      description: description || `Screenshot for step ${stepId}`,
    };

    this.artifacts.push(artifact);
    this.addLog("debug", "ResultsCollector", `Captured screenshot: ${filename}`, {
      stepId,
      size: processedBuffer.length,
    });

    return artifact;
  }

  /**
   * Process screenshot (resize, format conversion)
   */
  private async processScreenshot(buffer: Buffer): Promise<Buffer> {
    // For now, return as-is. In production, you might use sharp or another
    // image processing library for resizing/format conversion
    const { maxWidth, maxHeight, format } = this.options.screenshotOptions;

    // If no processing needed, return original
    if (!maxWidth && !maxHeight && format === "png") {
      return buffer;
    }

    // Placeholder for image processing
    // In production, use sharp or similar:
    // const sharp = require('sharp');
    // let pipeline = sharp(buffer);
    // if (maxWidth || maxHeight) {
    //   pipeline = pipeline.resize(maxWidth, maxHeight, { fit: 'inside' });
    // }
    // if (format === 'jpeg') {
    //   pipeline = pipeline.jpeg({ quality: this.options.screenshotOptions.quality });
    // } else if (format === 'webp') {
    //   pipeline = pipeline.webp({ quality: this.options.screenshotOptions.quality });
    // }
    // return pipeline.toBuffer();

    return buffer;
  }

  /**
   * Save test result to disk
   */
  async saveResult(result: TestResult): Promise<string> {
    const timestamp = result.startedAt.toISOString().replace(/[:.]/g, "-");
    const testDir = path.join(
      this.options.resultsDir,
      timestamp,
      result.testId
    );

    // Create directory structure
    fs.mkdirSync(testDir, { recursive: true });

    // Save screenshots
    if (this.options.keepScreenshotFiles && result.screenshots.length > 0) {
      const screenshotsDir = path.join(testDir, "screenshots");
      fs.mkdirSync(screenshotsDir, { recursive: true });

      for (let i = 0; i < result.screenshots.length; i++) {
        const screenshot = result.screenshots[i];
        const filename = `${String(i + 1).padStart(3, "0")}-${screenshot.stepId}.png`;
        const filePath = path.join(screenshotsDir, filename);
        fs.writeFileSync(filePath, Buffer.from(screenshot.data, "base64"));
      }
    }

    // Save execution log
    const logPath = path.join(testDir, "execution.log");
    const logContent = this.formatExecutionLogs(result);
    fs.writeFileSync(logPath, logContent);

    // Save result JSON
    const resultPath = path.join(testDir, "result.json");
    const resultJson = this.prepareResultJson(result);
    fs.writeFileSync(resultPath, JSON.stringify(resultJson, null, 2));

    // Generate HTML report if enabled
    if (this.options.generateHtmlReport) {
      const htmlPath = path.join(testDir, "report.html");
      const htmlContent = this.generateHtmlReport(result);
      fs.writeFileSync(htmlPath, htmlContent);
    }

    // Save metadata for quick indexing
    const metadataPath = path.join(testDir, "metadata.json");
    const metadata = this.createMetadata(result);
    fs.writeFileSync(metadataPath, JSON.stringify(metadata, null, 2));

    logInfo("ResultsCollector", `Results saved to: ${testDir}`);

    // Cleanup old results if needed
    await this.cleanupOldResults();

    return testDir;
  }

  /**
   * Format execution logs as text
   */
  private formatExecutionLogs(result: TestResult): string {
    const lines: string[] = [];

    // Header
    lines.push("=" .repeat(80));
    lines.push(`TEST EXECUTION LOG`);
    lines.push(`Test ID: ${result.testId}`);
    lines.push(`Flow: ${result.flowId} - ${result.flowName}`);
    lines.push(`Persona: ${result.persona}`);
    lines.push(`Network: ${result.network}`);
    lines.push(`Device: ${result.device}`);
    lines.push(`Started: ${result.startedAt.toISOString()}`);
    lines.push(`Completed: ${result.completedAt?.toISOString() || "N/A"}`);
    lines.push(`Duration: ${result.duration_ms}ms`);
    lines.push(`Status: ${result.status.toUpperCase()}`);
    lines.push("=".repeat(80));
    lines.push("");

    // Step logs
    lines.push("STEP EXECUTION:");
    lines.push("-".repeat(40));

    for (const step of result.steps) {
      const statusIcon = this.getStatusIcon(step.status);
      lines.push(
        `${statusIcon} [${step.action}] ${step.description} (${step.duration_ms}ms)`
      );
      if (step.error) {
        lines.push(`   ERROR: ${step.error}`);
      }
      if (step.verificationResult) {
        lines.push(
          `   Verification: ${step.verificationResult.passed ? "PASSED" : "FAILED"}`
        );
        if (step.verificationResult.found?.length) {
          lines.push(`   Found: ${step.verificationResult.found.join(", ")}`);
        }
      }
    }

    lines.push("");

    // Detailed logs
    if (this.options.includeDetailedLogs && result.logs.length > 0) {
      lines.push("DETAILED LOGS:");
      lines.push("-".repeat(40));

      for (const log of result.logs) {
        const levelStr = log.level.toUpperCase().padEnd(5);
        lines.push(`[${log.timestamp.toISOString()}] [${levelStr}] ${log.message}`);
      }
    }

    // Execution logs from this collector
    if (this.executionLogs.length > 0) {
      lines.push("");
      lines.push("COLLECTOR LOGS:");
      lines.push("-".repeat(40));

      for (const log of this.executionLogs) {
        const levelStr = log.level.toUpperCase().padEnd(5);
        lines.push(
          `[${log.timestamp.toISOString()}] [${levelStr}] [${log.module}] ${log.message}`
        );
      }
    }

    return lines.join("\n");
  }

  /**
   * Get status icon for logging
   */
  private getStatusIcon(status: TestStatus): string {
    switch (status) {
      case "passed":
        return "[PASS]";
      case "failed":
        return "[FAIL]";
      case "error":
        return "[ERR] ";
      case "skipped":
        return "[SKIP]";
      case "running":
        return "[RUN] ";
      default:
        return "[----]";
    }
  }

  /**
   * Prepare result JSON (remove large screenshot data for main JSON)
   */
  private prepareResultJson(result: TestResult): Record<string, unknown> {
    return {
      testId: result.testId,
      flowId: result.flowId,
      flowName: result.flowName,
      persona: result.persona,
      network: result.network,
      device: result.device,
      status: result.status,
      startedAt: result.startedAt.toISOString(),
      completedAt: result.completedAt?.toISOString(),
      duration_ms: result.duration_ms,
      sandboxId: result.sandboxId,
      vncUrl: result.vncUrl,
      error: result.error,
      steps: result.steps.map((step) => ({
        stepId: step.stepId,
        action: step.action,
        status: step.status,
        description: step.description,
        duration_ms: step.duration_ms,
        error: step.error,
        verificationResult: step.verificationResult,
        hasScreenshot: !!step.screenshot,
      })),
      screenshotCount: result.screenshots.length,
      logCount: result.logs.length,
    };
  }

  /**
   * Create metadata for quick indexing
   */
  private createMetadata(result: TestResult): ResultMetadata {
    const passedSteps = result.steps.filter((s) => s.status === "passed").length;
    const failedSteps = result.steps.filter((s) => s.status === "failed").length;

    return {
      runId: this.currentRunId || "unknown",
      testId: result.testId,
      flowId: result.flowId,
      timestamp: result.startedAt.toISOString(),
      status: result.status,
      duration_ms: result.duration_ms,
      stepsTotal: result.steps.length,
      stepsPassed: passedSteps,
      stepsFailed: failedSteps,
      artifactCount: result.screenshots.length + 1, // screenshots + log
    };
  }

  /**
   * Generate HTML report
   */
  private generateHtmlReport(result: TestResult): string {
    const statusColor = this.getStatusColor(result.status);
    const passedSteps = result.steps.filter((s) => s.status === "passed").length;
    const failedSteps = result.steps.filter((s) => s.status === "failed").length;

    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Test Report - ${result.flowName}</title>
    <style>
        :root {
            --bg-primary: #1a1a2e;
            --bg-secondary: #16213e;
            --bg-card: #0f3460;
            --text-primary: #e8e8e8;
            --text-secondary: #a0a0a0;
            --accent: #e94560;
            --success: #00d26a;
            --warning: #ffc107;
            --error: #dc3545;
            --info: #0dcaf0;
        }

        * { box-sizing: border-box; margin: 0; padding: 0; }

        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            background: var(--bg-primary);
            color: var(--text-primary);
            line-height: 1.6;
            padding: 2rem;
        }

        .container { max-width: 1200px; margin: 0 auto; }

        .header {
            background: var(--bg-secondary);
            padding: 2rem;
            border-radius: 12px;
            margin-bottom: 2rem;
        }

        .header h1 { margin-bottom: 0.5rem; }
        .header .flow-name { color: var(--accent); font-size: 1.2rem; }

        .status-badge {
            display: inline-block;
            padding: 0.5rem 1rem;
            border-radius: 6px;
            font-weight: bold;
            text-transform: uppercase;
            margin-top: 1rem;
        }

        .status-passed { background: var(--success); color: #000; }
        .status-failed { background: var(--error); color: #fff; }
        .status-error { background: var(--warning); color: #000; }
        .status-skipped { background: var(--text-secondary); color: #000; }

        .summary-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 1rem;
            margin-bottom: 2rem;
        }

        .summary-card {
            background: var(--bg-card);
            padding: 1.5rem;
            border-radius: 8px;
            text-align: center;
        }

        .summary-card .value {
            font-size: 2rem;
            font-weight: bold;
            color: var(--accent);
        }

        .summary-card .label {
            color: var(--text-secondary);
            font-size: 0.9rem;
            text-transform: uppercase;
        }

        .steps-section {
            background: var(--bg-secondary);
            padding: 2rem;
            border-radius: 12px;
            margin-bottom: 2rem;
        }

        .steps-section h2 { margin-bottom: 1.5rem; }

        .step {
            background: var(--bg-card);
            padding: 1rem 1.5rem;
            border-radius: 8px;
            margin-bottom: 1rem;
            border-left: 4px solid var(--text-secondary);
        }

        .step.passed { border-left-color: var(--success); }
        .step.failed { border-left-color: var(--error); }
        .step.error { border-left-color: var(--warning); }
        .step.skipped { border-left-color: var(--info); }

        .step-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 0.5rem;
        }

        .step-action {
            font-weight: bold;
            color: var(--accent);
        }

        .step-duration {
            color: var(--text-secondary);
            font-size: 0.9rem;
        }

        .step-description { color: var(--text-secondary); }

        .step-error {
            color: var(--error);
            margin-top: 0.5rem;
            padding: 0.5rem;
            background: rgba(220, 53, 69, 0.1);
            border-radius: 4px;
        }

        .step-verification {
            margin-top: 0.5rem;
            padding: 0.5rem;
            background: rgba(0, 210, 106, 0.1);
            border-radius: 4px;
        }

        .screenshots-section {
            background: var(--bg-secondary);
            padding: 2rem;
            border-radius: 12px;
            margin-bottom: 2rem;
        }

        .screenshots-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
            gap: 1rem;
        }

        .screenshot-card {
            background: var(--bg-card);
            padding: 1rem;
            border-radius: 8px;
        }

        .screenshot-card img {
            width: 100%;
            border-radius: 4px;
            cursor: pointer;
            transition: transform 0.2s;
        }

        .screenshot-card img:hover { transform: scale(1.02); }

        .screenshot-label {
            margin-top: 0.5rem;
            font-size: 0.9rem;
            color: var(--text-secondary);
        }

        .logs-section {
            background: var(--bg-secondary);
            padding: 2rem;
            border-radius: 12px;
        }

        .log-entry {
            font-family: 'Monaco', 'Menlo', monospace;
            font-size: 0.85rem;
            padding: 0.25rem 0;
            border-bottom: 1px solid var(--bg-card);
        }

        .log-timestamp { color: var(--text-secondary); }
        .log-level { font-weight: bold; }
        .log-level.info { color: var(--info); }
        .log-level.warn { color: var(--warning); }
        .log-level.error { color: var(--error); }
        .log-level.debug { color: var(--text-secondary); }

        .meta-info {
            margin-top: 2rem;
            padding: 1rem;
            background: var(--bg-card);
            border-radius: 8px;
            font-size: 0.9rem;
            color: var(--text-secondary);
        }

        .lightbox {
            display: none;
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.9);
            z-index: 1000;
            justify-content: center;
            align-items: center;
        }

        .lightbox.active { display: flex; }

        .lightbox img {
            max-width: 90%;
            max-height: 90%;
            border-radius: 8px;
        }

        .lightbox-close {
            position: absolute;
            top: 1rem;
            right: 1rem;
            color: #fff;
            font-size: 2rem;
            cursor: pointer;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Test Report</h1>
            <div class="flow-name">${this.escapeHtml(result.flowName)}</div>
            <div class="status-badge status-${result.status}">${result.status}</div>
        </div>

        <div class="summary-grid">
            <div class="summary-card">
                <div class="value">${result.duration_ms}ms</div>
                <div class="label">Duration</div>
            </div>
            <div class="summary-card">
                <div class="value">${result.steps.length}</div>
                <div class="label">Total Steps</div>
            </div>
            <div class="summary-card">
                <div class="value" style="color: var(--success)">${passedSteps}</div>
                <div class="label">Passed</div>
            </div>
            <div class="summary-card">
                <div class="value" style="color: var(--error)">${failedSteps}</div>
                <div class="label">Failed</div>
            </div>
        </div>

        <div class="steps-section">
            <h2>Step Execution</h2>
            ${result.steps
              .map(
                (step, index) => `
                <div class="step ${step.status}">
                    <div class="step-header">
                        <span class="step-action">${index + 1}. ${this.escapeHtml(step.action)}</span>
                        <span class="step-duration">${step.duration_ms}ms</span>
                    </div>
                    <div class="step-description">${this.escapeHtml(step.description)}</div>
                    ${step.error ? `<div class="step-error">Error: ${this.escapeHtml(step.error)}</div>` : ""}
                    ${
                      step.verificationResult
                        ? `
                        <div class="step-verification">
                            Verification: ${step.verificationResult.passed ? "PASSED" : "FAILED"}
                            ${step.verificationResult.found?.length ? `<br>Found: ${step.verificationResult.found.join(", ")}` : ""}
                        </div>
                    `
                        : ""
                    }
                </div>
            `
              )
              .join("")}
        </div>

        ${
          result.screenshots.length > 0
            ? `
        <div class="screenshots-section">
            <h2>Screenshots (${result.screenshots.length})</h2>
            <div class="screenshots-grid">
                ${result.screenshots
                  .map(
                    (screenshot, index) => `
                    <div class="screenshot-card">
                        <img src="screenshots/${String(index + 1).padStart(3, "0")}-${screenshot.stepId}.png"
                             alt="Step ${screenshot.stepId}"
                             onclick="openLightbox(this.src)">
                        <div class="screenshot-label">Step: ${screenshot.stepId}</div>
                    </div>
                `
                  )
                  .join("")}
            </div>
        </div>
        `
            : ""
        }

        <div class="logs-section">
            <h2>Execution Logs</h2>
            ${result.logs
              .map(
                (log) => `
                <div class="log-entry">
                    <span class="log-timestamp">[${log.timestamp.toISOString()}]</span>
                    <span class="log-level ${log.level}">[${log.level.toUpperCase()}]</span>
                    ${this.escapeHtml(log.message)}
                </div>
            `
              )
              .join("")}
        </div>

        <div class="meta-info">
            <strong>Test ID:</strong> ${result.testId}<br>
            <strong>Flow ID:</strong> ${result.flowId}<br>
            <strong>Persona:</strong> ${result.persona}<br>
            <strong>Network:</strong> ${result.network}<br>
            <strong>Device:</strong> ${result.device}<br>
            <strong>Started:</strong> ${result.startedAt.toISOString()}<br>
            <strong>Completed:</strong> ${result.completedAt?.toISOString() || "N/A"}<br>
            ${result.sandboxId ? `<strong>Sandbox ID:</strong> ${result.sandboxId}<br>` : ""}
            ${result.error ? `<strong>Error:</strong> ${this.escapeHtml(result.error)}<br>` : ""}
        </div>
    </div>

    <div class="lightbox" id="lightbox" onclick="closeLightbox()">
        <span class="lightbox-close">&times;</span>
        <img id="lightbox-img" src="" alt="Screenshot">
    </div>

    <script>
        function openLightbox(src) {
            document.getElementById('lightbox-img').src = src;
            document.getElementById('lightbox').classList.add('active');
        }

        function closeLightbox() {
            document.getElementById('lightbox').classList.remove('active');
        }

        document.addEventListener('keydown', function(e) {
            if (e.key === 'Escape') closeLightbox();
        });
    </script>
</body>
</html>`;
  }

  /**
   * Get status color for HTML report
   */
  private getStatusColor(status: TestStatus): string {
    switch (status) {
      case "passed":
        return "#00d26a";
      case "failed":
        return "#dc3545";
      case "error":
        return "#ffc107";
      case "skipped":
        return "#6c757d";
      default:
        return "#0dcaf0";
    }
  }

  /**
   * Escape HTML special characters
   */
  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  /**
   * Query past test results
   */
  async queryResults(options: QueryOptions = {}): Promise<ResultMetadata[]> {
    const results: ResultMetadata[] = [];

    if (!fs.existsSync(this.options.resultsDir)) {
      return results;
    }

    // Scan results directory
    const timestamps = fs.readdirSync(this.options.resultsDir);

    for (const timestamp of timestamps) {
      const timestampDir = path.join(this.options.resultsDir, timestamp);
      const stat = fs.statSync(timestampDir);

      if (!stat.isDirectory()) continue;

      // Parse timestamp filter
      const dirDate = this.parseTimestampDir(timestamp);
      if (options.startDate && dirDate < options.startDate) continue;
      if (options.endDate && dirDate > options.endDate) continue;

      const testDirs = fs.readdirSync(timestampDir);

      for (const testId of testDirs) {
        const metadataPath = path.join(timestampDir, testId, "metadata.json");

        if (!fs.existsSync(metadataPath)) continue;

        try {
          const metadata: ResultMetadata = JSON.parse(
            fs.readFileSync(metadataPath, "utf-8")
          );

          // Apply filters
          if (options.flowId && metadata.flowId !== options.flowId) continue;
          if (options.status) {
            const statuses = Array.isArray(options.status)
              ? options.status
              : [options.status];
            if (!statuses.includes(metadata.status)) continue;
          }

          results.push(metadata);
        } catch (error) {
          logWarning(
            "ResultsCollector",
            `Failed to read metadata: ${metadataPath}`
          );
        }
      }
    }

    // Sort results
    const sortBy = options.sortBy || "timestamp";
    const sortOrder = options.sortOrder || "desc";

    results.sort((a, b) => {
      let comparison = 0;
      switch (sortBy) {
        case "timestamp":
          comparison =
            new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime();
          break;
        case "duration":
          comparison = a.duration_ms - b.duration_ms;
          break;
        case "status":
          comparison = a.status.localeCompare(b.status);
          break;
      }
      return sortOrder === "asc" ? comparison : -comparison;
    });

    // Apply pagination
    const offset = options.offset || 0;
    const limit = options.limit || results.length;

    return results.slice(offset, offset + limit);
  }

  /**
   * Parse timestamp directory name back to Date
   */
  private parseTimestampDir(dirname: string): Date {
    // Format: 2024-01-11T12-30-45-123Z
    const normalized = dirname
      .replace(/-(\d{2})-(\d{2})-(\d{3})Z$/, ":$1:$2.$3Z")
      .replace(/T(\d{2})-/, "T$1:");
    return new Date(normalized);
  }

  /**
   * Get aggregated statistics across all results
   */
  async getAggregatedStats(options: QueryOptions = {}): Promise<AggregatedStats> {
    const results = await this.queryResults({ ...options, limit: undefined });

    const stats: AggregatedStats = {
      totalRuns: results.length,
      totalPassed: 0,
      totalFailed: 0,
      totalErrors: 0,
      averageDuration_ms: 0,
      passRate: 0,
      failRate: 0,
      byFlow: {},
      byNetwork: {},
      byPersona: {},
      recentFailures: [],
      timeRange: null,
    };

    if (results.length === 0) {
      return stats;
    }

    let totalDuration = 0;
    let minDate: Date | null = null;
    let maxDate: Date | null = null;

    for (const result of results) {
      // Status counts
      switch (result.status) {
        case "passed":
          stats.totalPassed++;
          break;
        case "failed":
          stats.totalFailed++;
          stats.recentFailures.push(result);
          break;
        case "error":
          stats.totalErrors++;
          stats.recentFailures.push(result);
          break;
      }

      // Duration
      totalDuration += result.duration_ms;

      // Time range
      const date = new Date(result.timestamp);
      if (!minDate || date < minDate) minDate = date;
      if (!maxDate || date > maxDate) maxDate = date;

      // By flow
      if (!stats.byFlow[result.flowId]) {
        stats.byFlow[result.flowId] = { passed: 0, failed: 0, avgDuration: 0 };
      }
      if (result.status === "passed") {
        stats.byFlow[result.flowId].passed++;
      } else if (result.status === "failed" || result.status === "error") {
        stats.byFlow[result.flowId].failed++;
      }
      stats.byFlow[result.flowId].avgDuration =
        (stats.byFlow[result.flowId].avgDuration + result.duration_ms) / 2;
    }

    stats.averageDuration_ms = Math.round(totalDuration / results.length);
    stats.passRate = (stats.totalPassed / results.length) * 100;
    stats.failRate =
      ((stats.totalFailed + stats.totalErrors) / results.length) * 100;
    stats.recentFailures = stats.recentFailures.slice(0, 10); // Keep only 10 most recent
    stats.timeRange =
      minDate && maxDate ? { start: minDate, end: maxDate } : null;

    return stats;
  }

  /**
   * Get full result details by test ID
   */
  async getResultById(
    testId: string
  ): Promise<{ result: Record<string, unknown>; path: string } | null> {
    // Scan results directory for the test ID
    if (!fs.existsSync(this.options.resultsDir)) {
      return null;
    }

    const timestamps = fs.readdirSync(this.options.resultsDir);

    for (const timestamp of timestamps) {
      const testDir = path.join(this.options.resultsDir, timestamp, testId);
      const resultPath = path.join(testDir, "result.json");

      if (fs.existsSync(resultPath)) {
        try {
          const result = JSON.parse(fs.readFileSync(resultPath, "utf-8"));
          return { result, path: testDir };
        } catch (error) {
          logError("ResultsCollector", `Failed to read result: ${resultPath}`);
          return null;
        }
      }
    }

    return null;
  }

  /**
   * Cleanup old results to stay under maxResultsToKeep
   */
  private async cleanupOldResults(): Promise<void> {
    if (!fs.existsSync(this.options.resultsDir)) {
      return;
    }

    const timestamps = fs.readdirSync(this.options.resultsDir).sort();

    // Count total results
    let totalResults = 0;
    const resultsByTimestamp: Array<{ timestamp: string; count: number }> = [];

    for (const timestamp of timestamps) {
      const timestampDir = path.join(this.options.resultsDir, timestamp);
      const stat = fs.statSync(timestampDir);

      if (!stat.isDirectory()) continue;

      const testDirs = fs
        .readdirSync(timestampDir)
        .filter((d) =>
          fs.statSync(path.join(timestampDir, d)).isDirectory()
        );

      totalResults += testDirs.length;
      resultsByTimestamp.push({ timestamp, count: testDirs.length });
    }

    // Remove oldest results if over limit
    if (totalResults > this.options.maxResultsToKeep) {
      const toRemove = totalResults - this.options.maxResultsToKeep;
      let removed = 0;

      for (const { timestamp, count } of resultsByTimestamp) {
        if (removed >= toRemove) break;

        const timestampDir = path.join(this.options.resultsDir, timestamp);

        try {
          fs.rmSync(timestampDir, { recursive: true });
          removed += count;
          logInfo(
            "ResultsCollector",
            `Cleaned up old results: ${timestamp} (${count} tests)`
          );
        } catch (error) {
          logWarning(
            "ResultsCollector",
            `Failed to cleanup: ${timestampDir}`
          );
        }
      }
    }
  }

  /**
   * Save run summary
   */
  async saveRunSummary(summary: TestRunSummary): Promise<string> {
    const timestamp = summary.startedAt.toISOString().replace(/[:.]/g, "-");
    const summaryDir = path.join(this.options.resultsDir, timestamp);

    fs.mkdirSync(summaryDir, { recursive: true });

    // Save summary JSON
    const summaryPath = path.join(summaryDir, "run-summary.json");
    const summaryJson = {
      runId: summary.runId,
      totalTests: summary.totalTests,
      passed: summary.passed,
      failed: summary.failed,
      errors: summary.errors,
      skipped: summary.skipped,
      startedAt: summary.startedAt.toISOString(),
      completedAt: summary.completedAt?.toISOString(),
      duration_ms: summary.duration_ms,
      passRate: (summary.passed / summary.totalTests) * 100,
      testIds: summary.results.map((r) => r.testId),
    };

    fs.writeFileSync(summaryPath, JSON.stringify(summaryJson, null, 2));

    // Generate run HTML report if enabled
    if (this.options.generateHtmlReport) {
      const htmlPath = path.join(summaryDir, "run-report.html");
      const htmlContent = this.generateRunHtmlReport(summary);
      fs.writeFileSync(htmlPath, htmlContent);
    }

    logInfo("ResultsCollector", `Run summary saved to: ${summaryDir}`);

    return summaryDir;
  }

  /**
   * Generate HTML report for entire run
   */
  private generateRunHtmlReport(summary: TestRunSummary): string {
    const passRate = ((summary.passed / summary.totalTests) * 100).toFixed(1);

    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Test Run Report - ${summary.runId}</title>
    <style>
        :root {
            --bg-primary: #1a1a2e;
            --bg-secondary: #16213e;
            --bg-card: #0f3460;
            --text-primary: #e8e8e8;
            --text-secondary: #a0a0a0;
            --accent: #e94560;
            --success: #00d26a;
            --warning: #ffc107;
            --error: #dc3545;
        }

        * { box-sizing: border-box; margin: 0; padding: 0; }

        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            background: var(--bg-primary);
            color: var(--text-primary);
            line-height: 1.6;
            padding: 2rem;
        }

        .container { max-width: 1200px; margin: 0 auto; }

        .header {
            background: var(--bg-secondary);
            padding: 2rem;
            border-radius: 12px;
            margin-bottom: 2rem;
            text-align: center;
        }

        .header h1 { margin-bottom: 0.5rem; }

        .pass-rate {
            font-size: 4rem;
            font-weight: bold;
            color: ${parseFloat(passRate) >= 80 ? "var(--success)" : parseFloat(passRate) >= 50 ? "var(--warning)" : "var(--error)"};
        }

        .summary-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
            gap: 1rem;
            margin-bottom: 2rem;
        }

        .summary-card {
            background: var(--bg-card);
            padding: 1.5rem;
            border-radius: 8px;
            text-align: center;
        }

        .summary-card .value {
            font-size: 2rem;
            font-weight: bold;
        }

        .summary-card .label {
            color: var(--text-secondary);
            font-size: 0.9rem;
        }

        .tests-table {
            background: var(--bg-secondary);
            border-radius: 12px;
            overflow: hidden;
        }

        table {
            width: 100%;
            border-collapse: collapse;
        }

        th, td {
            padding: 1rem;
            text-align: left;
            border-bottom: 1px solid var(--bg-card);
        }

        th {
            background: var(--bg-card);
            font-weight: 600;
        }

        tr:hover { background: var(--bg-card); }

        .status-badge {
            padding: 0.25rem 0.75rem;
            border-radius: 4px;
            font-size: 0.85rem;
            font-weight: bold;
        }

        .status-passed { background: var(--success); color: #000; }
        .status-failed { background: var(--error); color: #fff; }
        .status-error { background: var(--warning); color: #000; }

        a { color: var(--accent); text-decoration: none; }
        a:hover { text-decoration: underline; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Test Run Report</h1>
            <div class="pass-rate">${passRate}%</div>
            <div>Pass Rate</div>
        </div>

        <div class="summary-grid">
            <div class="summary-card">
                <div class="value">${summary.totalTests}</div>
                <div class="label">Total Tests</div>
            </div>
            <div class="summary-card">
                <div class="value" style="color: var(--success)">${summary.passed}</div>
                <div class="label">Passed</div>
            </div>
            <div class="summary-card">
                <div class="value" style="color: var(--error)">${summary.failed}</div>
                <div class="label">Failed</div>
            </div>
            <div class="summary-card">
                <div class="value" style="color: var(--warning)">${summary.errors}</div>
                <div class="label">Errors</div>
            </div>
            <div class="summary-card">
                <div class="value">${summary.duration_ms}ms</div>
                <div class="label">Duration</div>
            </div>
        </div>

        <div class="tests-table">
            <table>
                <thead>
                    <tr>
                        <th>Flow</th>
                        <th>Status</th>
                        <th>Duration</th>
                        <th>Steps</th>
                        <th>Report</th>
                    </tr>
                </thead>
                <tbody>
                    ${summary.results
                      .map(
                        (result) => `
                        <tr>
                            <td>${this.escapeHtml(result.flowName)}</td>
                            <td><span class="status-badge status-${result.status}">${result.status}</span></td>
                            <td>${result.duration_ms}ms</td>
                            <td>${result.steps.filter((s) => s.status === "passed").length}/${result.steps.length}</td>
                            <td><a href="${result.testId}/report.html">View</a></td>
                        </tr>
                    `
                      )
                      .join("")}
                </tbody>
            </table>
        </div>
    </div>
</body>
</html>`;
  }

  /**
   * Clear all collected data for current run
   */
  clear(): void {
    this.executionLogs = [];
    this.artifacts = [];
    this.currentRunId = null;
    this.currentTestId = null;
  }

  /**
   * Get collected artifacts
   */
  getArtifacts(): TestArtifact[] {
    return [...this.artifacts];
  }

  /**
   * Get collected logs
   */
  getLogs(): ExecutionLog[] {
    return [...this.executionLogs];
  }
}

// ============================================================================
// Factory function
// ============================================================================

/**
 * Create a results collector instance
 */
export function createResultsCollector(
  options?: ResultsCollectorOptions
): ResultsCollector {
  return new ResultsCollector(options);
}

// ============================================================================
// Global instance
// ============================================================================

export const resultsCollector = new ResultsCollector();
