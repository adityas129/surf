/**
 * Test Runner - Orchestrates IT automation test execution
 *
 * This module:
 * - Loads YAML configs (personas, networks, flows)
 * - Spawns E2B sandboxes in parallel
 * - Coordinates with flow-executor and network-simulator
 * - Collects results and generates reports
 */
import { v4 as uuidv4 } from "uuid";
import * as yaml from "yaml";
import * as fs from "fs";
import * as path from "path";
import { Sandbox } from "@e2b/desktop";
import { SANDBOX_TIMEOUT_MS, DEFAULT_RESOLUTION } from "@/lib/config";
import { logDebug, logError, logInfo, logWarning } from "@/lib/logger";
import {
  TestSSEEventType,
  type TestSSEEvent,
  type TestStatus,
  type StepResult,
  type TestResult,
  type TestRunSummary,
  type TestRequest,
} from "@/types/test";
import { createFlowExecutor, type StepExecutionContext } from "@/lib/flow-executor";
import { FlowRecorder, recordingStorage as testRecordingStorage } from "@/lib/flow/recorder";
import type { FlowRecording } from "@/types/flow";

// Re-export for consumers
export {
  TestSSEEventType,
  type TestSSEEvent,
  type TestStatus,
  type StepResult,
  type TestResult,
  type TestRunSummary,
  type TestRequest,
} from "@/types/test";

// ============================================================================
// Types for YAML Configs
// ============================================================================

export interface PersonaConfig {
  id: string;
  name: string;
  description: string;
  apps: string[];
  services: string[];
  environment?: {
    shell?: string;
    home_dir?: string;
    workspace_dir?: string;
  };
  browser?: {
    default?: string;
    bookmarks?: Array<{ name: string; url: string }>;
  };
  vscode_extensions?: string[];
  git?: {
    user_name?: string;
    user_email?: string;
  };
}

export interface NetworkConfig {
  id: string;
  name: string;
  description: string;
  latency_ms: number;
  packet_loss_percent?: number;
  bandwidth?: {
    download: number;
    upload: number;
  };
  dns?: {
    servers: string[];
    search_domains?: string[];
  };
  blocked_domains: string[];
  blocked_categories?: string[];
  captive_portal?: {
    enabled: boolean;
    url?: string;
    auth_required?: boolean;
  };
  firewall?: {
    default_policy: "allow" | "deny";
    rules: Array<{
      action: "allow" | "block";
      protocol: string;
      port?: number;
      ports?: number[];
      direction: "inbound" | "outbound" | "both";
      description?: string;
    }>;
  };
  proxy?: {
    enabled: boolean;
    http_proxy?: string;
    https_proxy?: string;
    no_proxy?: string[];
  };
  iptables_rules?: string[];
}

export interface DeviceConfig {
  id: string;
  name: string;
  type: string;
  platform: string;
  resolution: [number, number];
  dpi?: number;
  sandbox?: {
    provider: string;
    template?: string;
    timeout_ms?: number;
  };
  hardware?: {
    cpu_cores?: number;
    memory_gb?: number;
    storage_gb?: number;
  };
  capabilities?: {
    clipboard?: boolean;
    audio?: boolean;
    camera?: boolean;
    microphone?: boolean;
  };
}

export interface FlowStepConfig {
  id: string;
  action: string;
  target?: string;
  url?: string;
  text?: string;
  keys?: string;
  command?: string;
  coordinates?: [number, number];
  duration_ms?: number;
  timeout_seconds?: number;
  screenshot?: boolean;
  description: string;
  expected_result?: string;
  type?: string;
  expected?: string[];
  not_expected?: string[];
  fallback?: {
    action: string;
    target?: string;
    keys?: string;
  };
  on_error?: {
    action: string;
    reason?: string;
  };
}

export interface FlowConfig {
  id: string;
  name: string;
  description: string;
  category: string;
  priority?: string;
  estimated_duration_seconds?: number;
  metadata?: {
    author?: string;
    created?: string;
    version?: string;
    tags?: string[];
  };
  requirements?: {
    persona?: string;
    network?: string;
    device?: string;
  };
  preconditions?: Array<Record<string, boolean | string>>;
  steps: FlowStepConfig[];
  expected_outcome?: {
    status: string;
    description: string;
  };
  pass_criteria?: Array<Record<string, boolean | string>>;
  fail_criteria?: Array<Record<string, boolean | string>>;
  cleanup?: FlowStepConfig[];
  artifacts?: Array<{
    type: string;
    description: string;
  }>;
}

// ============================================================================
// Config Loader
// ============================================================================

const CONFIGS_DIR = path.join(process.cwd(), "configs");

export class ConfigLoader {
  private configsDir: string;
  private cache: Map<string, unknown> = new Map();

  constructor(configsDir: string = CONFIGS_DIR) {
    this.configsDir = configsDir;
  }

  /**
   * Load a YAML config file
   */
  private loadYaml<T>(filePath: string): T {
    const cacheKey = filePath;
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey) as T;
    }

    const fullPath = path.join(this.configsDir, filePath);
    if (!fs.existsSync(fullPath)) {
      throw new Error(`Config file not found: ${fullPath}`);
    }

    const content = fs.readFileSync(fullPath, "utf-8");
    const config = yaml.parse(content) as T;
    this.cache.set(cacheKey, config);
    return config;
  }

  /**
   * Load a persona config
   */
  loadPersona(personaId: string): PersonaConfig {
    return this.loadYaml<PersonaConfig>(`personas/${personaId}.yaml`);
  }

  /**
   * Load a network config
   */
  loadNetwork(networkId: string): NetworkConfig {
    return this.loadYaml<NetworkConfig>(`networks/${networkId}.yaml`);
  }

  /**
   * Load a device config
   */
  loadDevice(deviceId: string): DeviceConfig {
    return this.loadYaml<DeviceConfig>(`devices/${deviceId}.yaml`);
  }

  /**
   * Load a flow config
   */
  loadFlow(flowPath: string): FlowConfig {
    // flowPath is like "security/block-gambling"
    return this.loadYaml<FlowConfig>(`flows/${flowPath}.yaml`);
  }

  /**
   * List all available flows
   */
  listFlows(): string[] {
    const flowsDir = path.join(this.configsDir, "flows");
    const flows: string[] = [];

    const walkDir = (dir: string, prefix: string = "") => {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.isDirectory()) {
          walkDir(path.join(dir, entry.name), `${prefix}${entry.name}/`);
        } else if (entry.name.endsWith(".yaml")) {
          flows.push(`${prefix}${entry.name.replace(".yaml", "")}`);
        }
      }
    };

    if (fs.existsSync(flowsDir)) {
      walkDir(flowsDir);
    }

    return flows;
  }

  /**
   * List all available personas
   */
  listPersonas(): string[] {
    const personasDir = path.join(this.configsDir, "personas");
    if (!fs.existsSync(personasDir)) return [];

    return fs
      .readdirSync(personasDir)
      .filter((f) => f.endsWith(".yaml"))
      .map((f) => f.replace(".yaml", ""));
  }

  /**
   * List all available networks
   */
  listNetworks(): string[] {
    const networksDir = path.join(this.configsDir, "networks");
    if (!fs.existsSync(networksDir)) return [];

    return fs
      .readdirSync(networksDir)
      .filter((f) => f.endsWith(".yaml"))
      .map((f) => f.replace(".yaml", ""));
  }

  /**
   * List all available devices
   */
  listDevices(): string[] {
    const devicesDir = path.join(this.configsDir, "devices");
    if (!fs.existsSync(devicesDir)) return [];

    return fs
      .readdirSync(devicesDir)
      .filter((f) => f.endsWith(".yaml"))
      .map((f) => f.replace(".yaml", ""));
  }

  /**
   * Clear the config cache
   */
  clearCache(): void {
    this.cache.clear();
  }
}

// ============================================================================
// Test Runner
// ============================================================================

export interface TestRunnerOptions {
  maxParallel?: number;
  resolution?: [number, number];
  timeoutMs?: number;
  resultsDir?: string;
}

export class TestRunner {
  private configLoader: ConfigLoader;
  private options: Required<TestRunnerOptions>;
  private activeSandboxes: Map<string, Sandbox> = new Map();
  private abortController: AbortController | null = null;

  constructor(options: TestRunnerOptions = {}) {
    this.configLoader = new ConfigLoader();
    this.options = {
      maxParallel: options.maxParallel ?? 4,
      resolution: options.resolution ?? DEFAULT_RESOLUTION,
      timeoutMs: options.timeoutMs ?? SANDBOX_TIMEOUT_MS,
      resultsDir: options.resultsDir ?? path.join(process.cwd(), "results"),
    };
  }

  /**
   * Run a single test
   */
  async *runTest(request: TestRequest): AsyncGenerator<TestSSEEvent> {
    const runId = uuidv4();
    const testId = uuidv4();
    this.abortController = new AbortController();

    // Load configs
    let flow: FlowConfig;
    let persona: PersonaConfig | undefined;
    let network: NetworkConfig | undefined;
    let device: DeviceConfig;

    try {
      flow = this.configLoader.loadFlow(request.flow);
    } catch (error) {
      yield {
        type: TestSSEEventType.ERROR,
        runId,
        testId,
        data: { error: `Failed to load flow: ${request.flow}` },
        timestamp: new Date(),
      };
      return;
    }

    // Use flow requirements or request overrides
    const personaId =
      request.persona || flow.requirements?.persona || "engineer";
    const networkId =
      request.network || flow.requirements?.network || "corporate";
    const deviceId =
      request.device || flow.requirements?.device || "linux-desktop";

    try {
      persona = this.configLoader.loadPersona(personaId);
      network = this.configLoader.loadNetwork(networkId);
      device = this.configLoader.loadDevice(deviceId);
    } catch (error) {
      yield {
        type: TestSSEEventType.ERROR,
        runId,
        testId,
        data: {
          error: `Failed to load configs: ${error instanceof Error ? error.message : "Unknown error"}`,
        },
        timestamp: new Date(),
      };
      return;
    }

    // Initialize test result
    const testResult: TestResult = {
      testId,
      flowId: flow.id,
      flowName: flow.name,
      persona: personaId,
      network: networkId,
      device: deviceId,
      status: "pending",
      startedAt: new Date(),
      duration_ms: 0,
      steps: [],
      screenshots: [],
      logs: [],
      recordingId: testId,
      hasRecording: false,
    };

    // Create recorder for step-by-step playback
    const recorder = new FlowRecorder(testId);
    recorder.startRecording();

    // Emit run started
    yield {
      type: TestSSEEventType.RUN_STARTED,
      runId,
      data: {
        flow: flow.id,
        persona: personaId,
        network: networkId,
        device: deviceId,
        totalSteps: flow.steps.length,
      },
      timestamp: new Date(),
    };

    // Create sandbox
    let sandbox: Sandbox | null = null;
    try {
      const resolution =
        request.resolution || device.resolution || this.options.resolution;

      yield {
        type: TestSSEEventType.LOG,
        runId,
        testId,
        data: {
          level: "info",
          message: `Creating E2B sandbox with resolution ${resolution[0]}x${resolution[1]}`,
        },
        timestamp: new Date(),
      };

      sandbox = await Sandbox.create({
        resolution,
        dpi: device.dpi || 96,
        timeoutMs: device.sandbox?.timeout_ms || this.options.timeoutMs,
      });

      this.activeSandboxes.set(testId, sandbox);
      testResult.sandboxId = sandbox.sandboxId;

      // Start VNC stream
      await sandbox.stream.start();
      const vncUrl = sandbox.stream.getUrl();
      testResult.vncUrl = vncUrl;

      yield {
        type: TestSSEEventType.TEST_STARTED,
        runId,
        testId,
        data: {
          sandboxId: sandbox.sandboxId,
          vncUrl,
        },
        timestamp: new Date(),
      };

      testResult.status = "running";
      testResult.logs.push({
        timestamp: new Date(),
        level: "info",
        message: `Sandbox created: ${sandbox.sandboxId}`,
      });

      // Apply network configuration
      if (network) {
        yield* this.applyNetworkConfig(runId, testId, sandbox, network);
      }

      // Create FlowExecutor for Claude computer-use
      const flowExecutor = createFlowExecutor(sandbox, resolution, {
        maxRetries: 3,
        stepTimeoutMs: 60000,
        screenshotAfterEachAction: true,
        verboseLogging: true,
      });

      yield {
        type: TestSSEEventType.LOG,
        runId,
        testId,
        data: {
          level: "info",
          message: "FlowExecutor initialized - Claude computer-use ready",
        },
        timestamp: new Date(),
      };

      // Execute flow steps
      for (let i = 0; i < flow.steps.length; i++) {
        if (this.abortController.signal.aborted) {
          testResult.status = "error";
          testResult.error = "Test aborted by user";
          break;
        }

        const step = flow.steps[i];
        const stepResult: StepResult = {
          stepId: step.id,
          action: step.action,
          status: "pending",
          description: step.description,
          duration_ms: 0,
        };

        yield {
          type: TestSSEEventType.STEP_STARTED,
          runId,
          testId,
          stepId: step.id,
          data: {
            stepIndex: i,
            totalSteps: flow.steps.length,
            action: step.action,
            description: step.description,
          },
          timestamp: new Date(),
        };

        // Set current step in recorder for frame attribution
        recorder.setCurrentStep({
          id: step.id,
          name: step.description || step.action,
          description: step.description,
          prompt: `${step.action}: ${step.description}`,
          expectedState: { type: "screenshot" },
        });

        const stepStart = Date.now();

        try {
          // Execute the step using FlowExecutor with Claude computer-use
          stepResult.status = "running";

          yield {
            type: TestSSEEventType.LOG,
            runId,
            testId,
            stepId: step.id,
            data: {
              level: "info",
              message: `Executing step with Claude: ${step.action} - ${step.description}`,
            },
            timestamp: new Date(),
          };

          // Create execution context
          const context: StepExecutionContext = {
            stepIndex: i,
            totalSteps: flow.steps.length,
            previousResults: testResult.steps,
            flowId: flow.id,
            persona: personaId,
            network: networkId,
          };

          // Execute step using FlowExecutor
          const executionResult = await flowExecutor.executeStep(step, context);
          const { stepResult: executedStepResult, screenshot, verificationResult, claudeReasoning } = executionResult;

          // Copy results from executed step
          stepResult.status = executedStepResult.status;
          stepResult.duration_ms = executedStepResult.duration_ms;
          stepResult.error = executedStepResult.error;
          stepResult.verificationResult = executedStepResult.verificationResult;

          // Log Claude's reasoning if available
          if (claudeReasoning) {
            yield {
              type: TestSSEEventType.LOG,
              runId,
              testId,
              stepId: step.id,
              data: {
                level: "debug",
                message: `Claude reasoning: ${claudeReasoning.substring(0, 200)}...`,
              },
              timestamp: new Date(),
            };
          }

          // Handle screenshot and record frame
          if (screenshot) {
            stepResult.screenshot = screenshot;

            testResult.screenshots.push({
              stepId: step.id,
              timestamp: new Date(),
              data: screenshot,
            });

            // Capture frame for playback recording
            const frame = recorder.captureFrame({
              screenshot,
              reasoning: claudeReasoning,
            });

            yield {
              type: TestSSEEventType.SCREENSHOT,
              runId,
              testId,
              stepId: step.id,
              data: { screenshot },
              timestamp: new Date(),
            };

            // Emit frame captured event for real-time playback
            yield {
              type: TestSSEEventType.FRAME_CAPTURED,
              runId,
              testId,
              stepId: step.id,
              data: { frame },
              timestamp: new Date(),
            };
          }

          // Log verification result if this was a verify step
          if (verificationResult) {
            yield {
              type: TestSSEEventType.LOG,
              runId,
              testId,
              stepId: step.id,
              data: {
                level: verificationResult.passed ? "info" : "warn",
                message: `Verification ${verificationResult.passed ? "PASSED" : "FAILED"}: found=${JSON.stringify(verificationResult.found)}, confidence=${verificationResult.confidence}%`,
              },
              timestamp: new Date(),
            };
          }
        } catch (error) {
          stepResult.status = "failed";
          stepResult.error =
            error instanceof Error ? error.message : "Step execution failed";
          stepResult.duration_ms = Date.now() - stepStart;

          logError("TestRunner", `Step ${step.id} failed: ${stepResult.error}`);

          testResult.logs.push({
            timestamp: new Date(),
            level: "error",
            message: `Step ${step.id} failed: ${stepResult.error}`,
          });
        }

        testResult.steps.push(stepResult);

        yield {
          type: TestSSEEventType.STEP_COMPLETED,
          runId,
          testId,
          stepId: step.id,
          data: {
            status: stepResult.status,
            duration_ms: stepResult.duration_ms,
            error: stepResult.error,
          },
          timestamp: new Date(),
        };

        // If step failed and no fallback, potentially stop
        if (
          stepResult.status === "failed" &&
          !step.on_error &&
          !step.fallback
        ) {
          testResult.status = "failed";
          testResult.error = `Step ${step.id} failed: ${stepResult.error}`;
          break;
        }
      }

      // Determine final status
      if (testResult.status === "running") {
        const failedSteps = testResult.steps.filter(
          (s) => s.status === "failed"
        );
        testResult.status = failedSteps.length > 0 ? "failed" : "passed";
      }
    } catch (error) {
      testResult.status = "error";
      testResult.error =
        error instanceof Error ? error.message : "Unknown error";

      yield {
        type: TestSSEEventType.ERROR,
        runId,
        testId,
        data: { error: testResult.error },
        timestamp: new Date(),
      };
    } finally {
      // Stop recording and save
      const recording = recorder.stopRecording();
      if (recording.frames.length > 0) {
        await testRecordingStorage.save(runId, recording);
        testResult.hasRecording = true;
        logInfo("TestRunner", `Recording saved with ${recording.frames.length} frames for test ${testId}`);
      }

      // Cleanup sandbox
      if (sandbox) {
        try {
          await sandbox.kill();
        } catch {
          // Ignore cleanup errors
        }
        this.activeSandboxes.delete(testId);
      }

      testResult.completedAt = new Date();
      testResult.duration_ms =
        testResult.completedAt.getTime() - testResult.startedAt.getTime();

      // Save results
      await this.saveResults(runId, testResult);
    }

    // Emit test completed with recording info
    yield {
      type: TestSSEEventType.TEST_COMPLETED,
      runId,
      testId,
      data: {
        status: testResult.status,
        duration_ms: testResult.duration_ms,
        passedSteps: testResult.steps.filter((s) => s.status === "passed")
          .length,
        failedSteps: testResult.steps.filter((s) => s.status === "failed")
          .length,
        totalSteps: testResult.steps.length,
        hasRecording: testResult.hasRecording,
        recordingId: testResult.recordingId,
      },
      timestamp: new Date(),
    };

    // Emit run completed with playback info
    yield {
      type: TestSSEEventType.RUN_COMPLETED,
      runId,
      data: {
        totalTests: 1,
        passed: testResult.status === "passed" ? 1 : 0,
        failed: testResult.status === "failed" ? 1 : 0,
        errors: testResult.status === "error" ? 1 : 0,
        duration_ms: testResult.duration_ms,
        resultsPath: path.join(this.options.resultsDir, runId),
        hasRecording: testResult.hasRecording,
        playbackUrl: testResult.hasRecording ? `/api/test/playback/${runId}/${testResult.recordingId}` : undefined,
      },
      timestamp: new Date(),
    };
  }

  /**
   * Run multiple tests in parallel
   */
  async *runTests(requests: TestRequest[]): AsyncGenerator<TestSSEEvent> {
    const runId = uuidv4();
    this.abortController = new AbortController();

    yield {
      type: TestSSEEventType.RUN_STARTED,
      runId,
      data: {
        totalTests: requests.length,
        maxParallel: this.options.maxParallel,
      },
      timestamp: new Date(),
    };

    const results: TestResult[] = [];
    const startTime = Date.now();

    // Process in batches of maxParallel
    for (let i = 0; i < requests.length; i += this.options.maxParallel) {
      const batch = requests.slice(i, i + this.options.maxParallel);

      // Run batch in parallel
      const batchPromises = batch.map(async (request) => {
        const events: TestSSEEvent[] = [];
        for await (const event of this.runTest(request)) {
          events.push(event);
        }
        return events;
      });

      const batchResults = await Promise.all(batchPromises);

      // Yield all events from batch
      for (const events of batchResults) {
        for (const event of events) {
          yield event;
        }
      }
    }

    const duration_ms = Date.now() - startTime;

    yield {
      type: TestSSEEventType.RUN_COMPLETED,
      runId,
      data: {
        totalTests: requests.length,
        passed: results.filter((r) => r.status === "passed").length,
        failed: results.filter((r) => r.status === "failed").length,
        errors: results.filter((r) => r.status === "error").length,
        duration_ms,
        resultsPath: path.join(this.options.resultsDir, runId),
      },
      timestamp: new Date(),
    };
  }

  /**
   * Apply network configuration to sandbox
   */
  private async *applyNetworkConfig(
    runId: string,
    testId: string,
    sandbox: Sandbox,
    network: NetworkConfig
  ): AsyncGenerator<TestSSEEvent> {
    yield {
      type: TestSSEEventType.LOG,
      runId,
      testId,
      data: {
        level: "info",
        message: `Applying network configuration: ${network.name}`,
      },
      timestamp: new Date(),
    };

    try {
      // Apply iptables rules for blocked domains
      if (network.iptables_rules && network.iptables_rules.length > 0) {
        for (const rule of network.iptables_rules) {
          await sandbox.commands.run(`sudo iptables ${rule}`);
        }
        yield {
          type: TestSSEEventType.LOG,
          runId,
          testId,
          data: {
            level: "info",
            message: `Applied ${network.iptables_rules.length} iptables rules`,
          },
          timestamp: new Date(),
        };
      }

      // Apply latency simulation using tc (traffic control)
      if (network.latency_ms > 0) {
        await sandbox.commands.run(
          `sudo tc qdisc add dev eth0 root netem delay ${network.latency_ms}ms`
        );
        yield {
          type: TestSSEEventType.LOG,
          runId,
          testId,
          data: {
            level: "info",
            message: `Applied latency simulation: ${network.latency_ms}ms`,
          },
          timestamp: new Date(),
        };
      }

      // Apply packet loss if configured
      if (network.packet_loss_percent && network.packet_loss_percent > 0) {
        await sandbox.commands.run(
          `sudo tc qdisc change dev eth0 root netem loss ${network.packet_loss_percent}%`
        );
      }

      // Block domains via /etc/hosts if iptables not available
      if (network.blocked_domains && network.blocked_domains.length > 0) {
        const hostsEntries = network.blocked_domains
          .filter((d) => !d.includes("*")) // Skip wildcards for /etc/hosts
          .map((d) => `127.0.0.1 ${d}`)
          .join("\n");

        if (hostsEntries) {
          await sandbox.commands.run(
            `echo '${hostsEntries}' | sudo tee -a /etc/hosts`
          );
        }
      }

      yield {
        type: TestSSEEventType.NETWORK_CONFIGURED,
        runId,
        testId,
        data: {
          networkId: network.id,
          latency_ms: network.latency_ms,
          blocked_domains: network.blocked_domains.length,
        },
        timestamp: new Date(),
      };
    } catch (error) {
      yield {
        type: TestSSEEventType.LOG,
        runId,
        testId,
        data: {
          level: "warn",
          message: `Failed to apply some network rules: ${error instanceof Error ? error.message : "Unknown error"}`,
        },
        timestamp: new Date(),
      };
    }
  }

  /**
   * Save test results to disk
   */
  private async saveResults(
    runId: string,
    result: TestResult
  ): Promise<string> {
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const resultsDir = path.join(
      this.options.resultsDir,
      timestamp,
      result.testId
    );

    // Create directory structure
    if (!fs.existsSync(resultsDir)) {
      fs.mkdirSync(resultsDir, { recursive: true });
    }

    // Save result JSON
    const resultPath = path.join(resultsDir, "result.json");
    fs.writeFileSync(resultPath, JSON.stringify(result, null, 2));

    // Save screenshots
    const screenshotsDir = path.join(resultsDir, "screenshots");
    if (!fs.existsSync(screenshotsDir)) {
      fs.mkdirSync(screenshotsDir, { recursive: true });
    }

    for (let i = 0; i < result.screenshots.length; i++) {
      const screenshot = result.screenshots[i];
      const screenshotPath = path.join(
        screenshotsDir,
        `${i + 1}-${screenshot.stepId}.png`
      );
      fs.writeFileSync(screenshotPath, Buffer.from(screenshot.data, "base64"));
    }

    // Save execution log
    const logPath = path.join(resultsDir, "execution.log");
    const logContent = result.logs
      .map(
        (log) =>
          `[${log.timestamp.toISOString()}] [${log.level.toUpperCase()}] ${log.message}`
      )
      .join("\n");
    fs.writeFileSync(logPath, logContent);

    logInfo("TestRunner", `Results saved to: ${resultsDir}`);
    return resultsDir;
  }

  /**
   * Abort all running tests
   */
  abort(): void {
    if (this.abortController) {
      this.abortController.abort();
    }

    // Kill all active sandboxes
    for (const [testId, sandbox] of this.activeSandboxes) {
      sandbox.kill().catch(() => {
        logWarning("TestRunner", `Failed to kill sandbox for test ${testId}`);
      });
    }
    this.activeSandboxes.clear();
  }

  /**
   * Get config loader for external access
   */
  getConfigLoader(): ConfigLoader {
    return this.configLoader;
  }
}

// Global test runner instance
export const testRunner = new TestRunner();
