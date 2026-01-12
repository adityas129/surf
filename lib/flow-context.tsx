"use client";

import * as React from "react";
import { TestSSEEventType } from "@/types/test";

// ============================================================================
// Types for Test API Integration
// ============================================================================

export interface FlowInfo {
  id: string; // e.g., "security/block-gambling"
  name: string;
  category: string;
}

export interface TestConfigs {
  flows: string[];
  personas: string[];
  networks: string[];
  devices: string[];
}

export interface StepResult {
  stepId: string;
  action: string;
  status: "pending" | "running" | "passed" | "failed" | "error" | "skipped";
  description: string;
  screenshot?: string;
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

export interface TestExecution {
  runId: string;
  testId: string;
  flow: string;
  flowName: string;
  persona: string;
  network: string;
  device: string;
  status: "pending" | "running" | "passed" | "failed" | "error";
  sandboxId?: string;
  vncUrl?: string;
  steps: StepResult[];
  screenshots: Array<{
    stepId: string;
    timestamp: Date;
    data: string;
  }>;
  logs: Array<{
    timestamp: Date;
    level: "info" | "warn" | "error" | "debug";
    message: string;
  }>;
  startedAt?: Date;
  completedAt?: Date;
  duration_ms: number;
  error?: string;
  /** Whether recording is available for playback */
  hasRecording?: boolean;
  /** Recording ID for playback API */
  recordingId?: string;
  /** Playback URL for the recording */
  playbackUrl?: string;
}

// ============================================================================
// Context State
// ============================================================================

interface FlowContextState {
  // Available configs
  configs: TestConfigs;
  isLoadingConfigs: boolean;

  // Selected options
  selectedFlow: string | null;
  selectedPersona: string | null;
  selectedNetwork: string | null;
  selectedDevice: string | null;

  // Execution state
  isExecuting: boolean;
  currentExecution: TestExecution | null;
  executionError: string | null;

  // Actions
  loadConfigs: () => Promise<void>;
  selectFlow: (flowId: string) => void;
  selectPersona: (personaId: string | null) => void;
  selectNetwork: (networkId: string | null) => void;
  selectDevice: (deviceId: string | null) => void;
  executeTest: () => Promise<void>;
  cancelExecution: () => void;
}

const FlowContext = React.createContext<FlowContextState | null>(null);

// ============================================================================
// Provider
// ============================================================================

export function FlowProvider({ children }: { children: React.ReactNode }) {
  // Config state
  const [configs, setConfigs] = React.useState<TestConfigs>({
    flows: [],
    personas: [],
    networks: [],
    devices: [],
  });
  const [isLoadingConfigs, setIsLoadingConfigs] = React.useState(false);

  // Selection state
  const [selectedFlow, setSelectedFlow] = React.useState<string | null>(null);
  const [selectedPersona, setSelectedPersona] = React.useState<string | null>(null);
  const [selectedNetwork, setSelectedNetwork] = React.useState<string | null>(null);
  const [selectedDevice, setSelectedDevice] = React.useState<string | null>(null);

  // Execution state
  const [isExecuting, setIsExecuting] = React.useState(false);
  const [currentExecution, setCurrentExecution] = React.useState<TestExecution | null>(null);
  const [executionError, setExecutionError] = React.useState<string | null>(null);

  const abortControllerRef = React.useRef<AbortController | null>(null);

  // Load configs from /api/test
  const loadConfigs = React.useCallback(async () => {
    setIsLoadingConfigs(true);
    try {
      const response = await fetch("/api/test");
      const data = await response.json();

      const newConfigs: TestConfigs = {
        flows: data.flows || [],
        personas: data.personas || [],
        networks: data.networks || [],
        devices: data.devices || [],
      };
      setConfigs(newConfigs);

      // Auto-select first flow if not already selected
      // Persona, network, and device default to null (meaning "all")
      if (newConfigs.flows.length > 0 && !selectedFlow) {
        setSelectedFlow(newConfigs.flows[0]);
      }
      // Note: persona, network, device are intentionally left as null
      // to default to "All" option which runs all permutations
    } catch (error) {
      console.error("Failed to load configs:", error);
    } finally {
      setIsLoadingConfigs(false);
    }
  }, [selectedFlow]);

  // Selection actions
  const selectFlow = React.useCallback((flowId: string) => {
    setSelectedFlow(flowId);
  }, []);

  const selectPersona = React.useCallback((personaId: string | null) => {
    setSelectedPersona(personaId);
  }, []);

  const selectNetwork = React.useCallback((networkId: string | null) => {
    setSelectedNetwork(networkId);
  }, []);

  const selectDevice = React.useCallback((deviceId: string | null) => {
    setSelectedDevice(deviceId);
  }, []);

  // Execute test via /api/test POST
  const executeTest = React.useCallback(async () => {
    if (!selectedFlow) {
      setExecutionError("No flow selected");
      return;
    }

    setIsExecuting(true);
    setExecutionError(null);
    setCurrentExecution(null);

    abortControllerRef.current = new AbortController();

    try {
      const response = await fetch("/api/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          flow: selectedFlow,
          persona: selectedPersona,
          network: selectedNetwork,
          device: selectedDevice,
          resolution: [1024, 768],
        }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to start test");
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("No response body");
      }

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const event = JSON.parse(line.slice(6));
              handleTestEvent(event);
            } catch (e) {
              console.error("Failed to parse event:", e);
            }
          }
        }
      }
    } catch (error) {
      if (error instanceof Error && error.name !== "AbortError") {
        setExecutionError(error.message);
      }
    } finally {
      setIsExecuting(false);
      abortControllerRef.current = null;
    }
  }, [selectedFlow, selectedPersona, selectedNetwork, selectedDevice]);

  // Handle SSE events from /api/test
  const handleTestEvent = React.useCallback(
    (event: { type: TestSSEEventType; runId?: string; testId?: string; stepId?: string; data?: unknown; timestamp: Date }) => {
      switch (event.type) {
        case TestSSEEventType.RUN_STARTED:
          setCurrentExecution({
            runId: event.runId || "",
            testId: "",
            flow: selectedFlow || "",
            flowName: selectedFlow?.split("/").pop() || "",
            persona: selectedPersona || "",
            network: selectedNetwork || "",
            device: selectedDevice || "",
            status: "running",
            steps: [],
            screenshots: [],
            logs: [],
            duration_ms: 0,
            startedAt: new Date(),
          });
          break;

        case TestSSEEventType.TEST_STARTED: {
          const testData = event.data as {
            flowId: string;
            flowName: string;
            persona: string;
            network: string;
            device: string;
            sandboxId?: string;
            vncUrl?: string;
          };
          setCurrentExecution((prev) => {
            if (!prev) return prev;
            return {
              ...prev,
              testId: event.testId || "",
              flowName: testData?.flowName || prev.flowName,
              sandboxId: testData?.sandboxId,
              vncUrl: testData?.vncUrl,
            };
          });
          break;
        }

        case TestSSEEventType.STEP_STARTED: {
          const stepData = event.data as {
            stepId: string;
            action: string;
            description: string;
          };
          setCurrentExecution((prev) => {
            if (!prev) return prev;
            const newStep: StepResult = {
              stepId: stepData?.stepId || event.stepId || "",
              action: stepData?.action || "",
              status: "running",
              description: stepData?.description || "",
              duration_ms: 0,
            };
            return {
              ...prev,
              steps: [...prev.steps, newStep],
            };
          });
          break;
        }

        case TestSSEEventType.STEP_COMPLETED: {
          const stepResult = event.data as StepResult;
          setCurrentExecution((prev) => {
            if (!prev) return prev;
            return {
              ...prev,
              steps: prev.steps.map((s) =>
                s.stepId === (stepResult?.stepId || event.stepId)
                  ? { ...s, ...stepResult, status: stepResult?.status || "passed" }
                  : s
              ),
            };
          });
          break;
        }

        case TestSSEEventType.SCREENSHOT: {
          const screenshotData = event.data as {
            stepId: string;
            data: string;
          };
          setCurrentExecution((prev) => {
            if (!prev) return prev;
            return {
              ...prev,
              screenshots: [
                ...prev.screenshots,
                {
                  stepId: screenshotData?.stepId || event.stepId || "",
                  timestamp: new Date(),
                  data: screenshotData?.data || "",
                },
              ],
            };
          });
          break;
        }

        case TestSSEEventType.NETWORK_CONFIGURED: {
          const logData = event.data as { message?: string };
          setCurrentExecution((prev) => {
            if (!prev) return prev;
            return {
              ...prev,
              logs: [
                ...prev.logs,
                {
                  timestamp: new Date(),
                  level: "info",
                  message: logData?.message || "Network configured",
                },
              ],
            };
          });
          break;
        }

        case TestSSEEventType.LOG: {
          const logData = event.data as {
            level: "info" | "warn" | "error" | "debug";
            message: string;
          };
          setCurrentExecution((prev) => {
            if (!prev) return prev;
            return {
              ...prev,
              logs: [
                ...prev.logs,
                {
                  timestamp: new Date(),
                  level: logData?.level || "info",
                  message: logData?.message || "",
                },
              ],
            };
          });
          break;
        }

        case TestSSEEventType.TEST_COMPLETED: {
          const resultData = event.data as {
            status: "passed" | "failed" | "error";
            duration_ms: number;
            steps?: StepResult[];
            hasRecording?: boolean;
            recordingId?: string;
          };
          setCurrentExecution((prev) => {
            if (!prev) return prev;
            return {
              ...prev,
              status: resultData?.status || "passed",
              duration_ms: resultData?.duration_ms || 0,
              steps: resultData?.steps || prev.steps,
              completedAt: new Date(),
              hasRecording: resultData?.hasRecording,
              recordingId: resultData?.recordingId,
            };
          });
          break;
        }

        case TestSSEEventType.RUN_COMPLETED: {
          const summaryData = event.data as {
            passed: number;
            failed: number;
            duration_ms: number;
            hasRecording?: boolean;
            playbackUrl?: string;
          };
          setCurrentExecution((prev) => {
            if (!prev) return prev;
            const status =
              summaryData?.failed === 0 ? "passed" : "failed";
            return {
              ...prev,
              status,
              duration_ms: summaryData?.duration_ms || prev.duration_ms,
              completedAt: new Date(),
              hasRecording: summaryData?.hasRecording,
              playbackUrl: summaryData?.playbackUrl,
            };
          });
          break;
        }

        case TestSSEEventType.ERROR: {
          const errorData = event.data as { error: string };
          setExecutionError(errorData?.error || "Unknown error");
          setCurrentExecution((prev) => {
            if (!prev) return prev;
            return {
              ...prev,
              status: "error",
              error: errorData?.error,
            };
          });
          break;
        }
      }
    },
    [selectedFlow, selectedPersona, selectedNetwork, selectedDevice]
  );

  // Cancel execution
  const cancelExecution = React.useCallback(() => {
    abortControllerRef.current?.abort();
  }, []);

  const value: FlowContextState = {
    configs,
    isLoadingConfigs,
    selectedFlow,
    selectedPersona,
    selectedNetwork,
    selectedDevice,
    isExecuting,
    currentExecution,
    executionError,
    loadConfigs,
    selectFlow,
    selectPersona,
    selectNetwork,
    selectDevice,
    executeTest,
    cancelExecution,
  };

  return <FlowContext.Provider value={value}>{children}</FlowContext.Provider>;
}

// ============================================================================
// Hook
// ============================================================================

export function useFlow() {
  const context = React.useContext(FlowContext);
  if (!context) {
    throw new Error("useFlow must be used within a FlowProvider");
  }
  return context;
}
