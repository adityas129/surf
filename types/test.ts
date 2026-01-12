/**
 * Shared types for IT automation tests
 * These types are used by both client and server code
 */

// ============================================================================
// SSE Event Types
// ============================================================================

export enum TestSSEEventType {
  RUN_STARTED = "run_started",
  TEST_STARTED = "test_started",
  STEP_STARTED = "step_started",
  STEP_COMPLETED = "step_completed",
  SCREENSHOT = "screenshot",
  FRAME_CAPTURED = "frame_captured",
  NETWORK_CONFIGURED = "network_configured",
  TEST_COMPLETED = "test_completed",
  RUN_COMPLETED = "run_completed",
  LOG = "log",
  ERROR = "error",
}

export interface TestSSEEvent {
  type: TestSSEEventType;
  runId?: string;
  testId?: string;
  stepId?: string;
  data?: unknown;
  timestamp: Date;
}

// ============================================================================
// Test Execution Types
// ============================================================================

export type TestStatus =
  | "pending"
  | "running"
  | "passed"
  | "failed"
  | "error"
  | "skipped";

export interface StepResult {
  stepId: string;
  action: string;
  status: TestStatus;
  description: string;
  screenshot?: string; // Base64 encoded
  duration_ms: number;
  error?: string;
  verificationResult?: {
    passed: boolean;
    expected?: string[];
    not_expected?: string[];
    found?: string[];
    confidence?: number;
  };
}

export interface TestResult {
  testId: string;
  flowId: string;
  flowName: string;
  persona: string;
  network: string;
  device: string;
  status: TestStatus;
  startedAt: Date;
  completedAt?: Date;
  duration_ms: number;
  sandboxId?: string;
  vncUrl?: string;
  steps: StepResult[];
  screenshots: Array<{
    stepId: string;
    timestamp: Date;
    data: string; // Base64
  }>;
  logs: Array<{
    timestamp: Date;
    level: "info" | "warn" | "error" | "debug";
    message: string;
  }>;
  error?: string;
  /** Recording ID for playback - stored in recordingStorage */
  recordingId?: string;
  /** Whether recording is available for playback */
  hasRecording?: boolean;
}

export interface TestRunSummary {
  runId: string;
  totalTests: number;
  passed: number;
  failed: number;
  errors: number;
  skipped: number;
  startedAt: Date;
  completedAt?: Date;
  duration_ms: number;
  results: TestResult[];
}

// ============================================================================
// Test Request
// ============================================================================

export interface TestRequest {
  flow: string; // e.g., "security/block-gambling"
  persona?: string; // e.g., "engineer"
  network?: string; // e.g., "corporate"
  device?: string; // e.g., "linux-desktop"
  parallel?: number; // Number of parallel sandboxes
  resolution?: [number, number];
}
