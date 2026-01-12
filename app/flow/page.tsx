"use client";

import * as React from "react";
import { FlowProvider, useFlow } from "@/lib/flow-context";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Play,
  Stop,
  ArrowLeft,
  ArrowsClockwise,
  Check,
  X,
  CircleNotch,
  User,
  WifiHigh,
  Desktop,
  FlowArrow,
  VideoCamera,
} from "@phosphor-icons/react";
import Link from "next/link";
import { PlaybackViewer } from "@/components/flow/playback-viewer";
import type { FlowRecording } from "@/types/flow";

// ============================================================================
// Config Selector Component
// ============================================================================

interface ConfigSelectorProps {
  label: string;
  icon: React.ReactNode;
  options: string[];
  value: string | null;
  onChange: (value: string | null) => void;
  disabled?: boolean;
  formatOption?: (option: string) => string;
  showAllOption?: boolean;
}

function ConfigSelector({
  label,
  icon,
  options,
  value,
  onChange,
  disabled,
  formatOption = (opt) => opt,
  showAllOption = false,
}: ConfigSelectorProps) {
  return (
    <div className="space-y-2">
      <label className="flex items-center gap-2 text-sm font-mono text-fg-300 uppercase">
        {icon}
        {label}
      </label>
      <select
        value={value || "all"}
        onChange={(e) => onChange(e.target.value === "all" ? null : e.target.value)}
        disabled={disabled}
        className="w-full p-2.5 bg-bg-200 border border-border rounded-sm font-mono text-sm focus:outline-none focus:ring-1 focus:ring-accent disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {options.length === 0 ? (
          <option value="">No options available</option>
        ) : (
          <>
            {showAllOption && (
              <option value="all">All ({options.length})</option>
            )}
            {options.map((option) => (
              <option key={option} value={option}>
                {formatOption(option)}
              </option>
            ))}
          </>
        )}
      </select>
    </div>
  );
}

// ============================================================================
// Step Status Badge
// ============================================================================

function StepStatusBadge({
  status,
}: {
  status: "pending" | "running" | "passed" | "failed" | "error" | "skipped";
}) {
  switch (status) {
    case "running":
      return (
        <span className="flex items-center gap-1 text-accent">
          <CircleNotch className="animate-spin" size={14} />
          Running
        </span>
      );
    case "passed":
      return (
        <span className="flex items-center gap-1 text-success">
          <Check size={14} weight="bold" />
          Passed
        </span>
      );
    case "failed":
    case "error":
      return (
        <span className="flex items-center gap-1 text-error">
          <X size={14} weight="bold" />
          {status === "error" ? "Error" : "Failed"}
        </span>
      );
    case "skipped":
      return <span className="text-fg-300">Skipped</span>;
    default:
      return <span className="text-fg-300">Pending</span>;
  }
}

// ============================================================================
// Execution View Component
// ============================================================================

function ExecutionView() {
  const { currentExecution, isExecuting, cancelExecution } = useFlow();

  if (!currentExecution) return null;

  const passedSteps = currentExecution.steps.filter(
    (s) => s.status === "passed"
  ).length;
  const failedSteps = currentExecution.steps.filter(
    (s) => s.status === "failed" || s.status === "error"
  ).length;
  const totalSteps = currentExecution.steps.length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-mono font-medium">
            {currentExecution.status === "running" ? "Executing" : "Completed"}:{" "}
            {currentExecution.flow}
          </h2>
          <p className="text-sm text-fg-300">
            {passedSteps} passed, {failedSteps} failed, {totalSteps} total steps
          </p>
        </div>

        {isExecuting && (
          <Button variant="error" onClick={cancelExecution}>
            <Stop size={16} className="mr-2" />
            Cancel
          </Button>
        )}
      </div>

      {/* VNC Viewer */}
      {currentExecution.vncUrl && (
        <Card variant="layer">
          <CardHeader>
            <CardTitle className="text-sm">Live View</CardTitle>
          </CardHeader>
          <CardContent>
            <iframe
              src={currentExecution.vncUrl}
              className="w-full h-[400px] rounded-sm border border-border"
              allow="clipboard-read; clipboard-write"
            />
          </CardContent>
        </Card>
      )}

      {/* Steps */}
      <Card variant="layer">
        <CardHeader>
          <CardTitle className="text-sm">Test Steps</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {currentExecution.steps.length === 0 ? (
              <p className="text-fg-300 text-sm">Waiting for steps...</p>
            ) : (
              currentExecution.steps.map((step, index) => (
                <div
                  key={step.stepId}
                  className="flex items-center justify-between p-3 bg-bg-200 rounded-sm"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-mono text-fg-300 w-6">
                      {index + 1}.
                    </span>
                    <div>
                      <p className="text-sm font-medium">{step.description}</p>
                      <p className="text-xs text-fg-300">
                        {step.action}
                        {step.duration_ms > 0 && ` • ${step.duration_ms}ms`}
                      </p>
                    </div>
                  </div>
                  <StepStatusBadge status={step.status} />
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Latest Screenshot */}
      {currentExecution.screenshots.length > 0 && (
        <Card variant="layer">
          <CardHeader>
            <CardTitle className="text-sm">Latest Screenshot</CardTitle>
          </CardHeader>
          <CardContent>
            <img
              src={`data:image/png;base64,${currentExecution.screenshots[currentExecution.screenshots.length - 1].data}`}
              alt="Latest screenshot"
              className="w-full rounded-sm border border-border"
            />
          </CardContent>
        </Card>
      )}

      {/* Logs */}
      {currentExecution.logs.length > 0 && (
        <Card variant="layer">
          <CardHeader>
            <CardTitle className="text-sm">Logs</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="bg-bg-300 rounded-sm p-3 max-h-48 overflow-y-auto font-mono text-xs">
              {currentExecution.logs.map((log, index) => (
                <div
                  key={index}
                  className={`${
                    log.level === "error"
                      ? "text-error"
                      : log.level === "warn"
                        ? "text-warning"
                        : "text-fg-300"
                  }`}
                >
                  [{log.level.toUpperCase()}] {log.message}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ============================================================================
// Results View Component
// ============================================================================

function ResultsView({ onReset }: { onReset: () => void }) {
  const { currentExecution } = useFlow();
  const [recording, setRecording] = React.useState<FlowRecording | null>(null);
  const [isLoadingRecording, setIsLoadingRecording] = React.useState(false);
  const [showPlayback, setShowPlayback] = React.useState(false);

  // Fetch recording when available
  React.useEffect(() => {
    if (currentExecution?.hasRecording && currentExecution.runId && currentExecution.recordingId) {
      setIsLoadingRecording(true);
      fetch(`/api/test/playback/${currentExecution.runId}/${currentExecution.recordingId}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.recording) {
            setRecording(data.recording);
          }
        })
        .catch((err) => {
          console.error("Failed to load recording:", err);
        })
        .finally(() => {
          setIsLoadingRecording(false);
        });
    }
  }, [currentExecution?.hasRecording, currentExecution?.runId, currentExecution?.recordingId]);

  if (!currentExecution) return null;

  const passedSteps = currentExecution.steps.filter(
    (s) => s.status === "passed"
  ).length;
  const failedSteps = currentExecution.steps.filter(
    (s) => s.status === "failed" || s.status === "error"
  ).length;

  // Build step status map for playback
  const stepStatuses = new Map(
    currentExecution.steps.map((s) => [s.stepId, s.status])
  );

  return (
    <div className="space-y-6">
      {/* Summary Card */}
      <Card
        variant="layer"
        className={
          currentExecution.status === "passed"
            ? "border-success/30"
            : "border-error/30"
        }
      >
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {currentExecution.status === "passed" ? (
              <>
                <Check size={20} className="text-success" weight="bold" />
                Test Passed
              </>
            ) : (
              <>
                <X size={20} className="text-error" weight="bold" />
                Test Failed
              </>
            )}
          </CardTitle>
          <CardDescription>
            {currentExecution.flow} • {currentExecution.persona} •{" "}
            {currentExecution.network}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-2xl font-mono font-bold text-success">
                {passedSteps}
              </p>
              <p className="text-xs text-fg-300">Passed</p>
            </div>
            <div>
              <p className="text-2xl font-mono font-bold text-error">
                {failedSteps}
              </p>
              <p className="text-xs text-fg-300">Failed</p>
            </div>
            <div>
              <p className="text-2xl font-mono font-bold">
                {(currentExecution.duration_ms / 1000).toFixed(1)}s
              </p>
              <p className="text-xs text-fg-300">Duration</p>
            </div>
          </div>

          {/* Playback toggle */}
          {(recording || isLoadingRecording || currentExecution.hasRecording) && (
            <div className="mt-4 pt-4 border-t border-border">
              <Button
                variant={showPlayback ? "accent" : "outline"}
                className="w-full"
                onClick={() => setShowPlayback(!showPlayback)}
                disabled={isLoadingRecording}
              >
                <VideoCamera size={16} className="mr-2" />
                {isLoadingRecording
                  ? "Loading Recording..."
                  : showPlayback
                    ? "Hide Step Playback"
                    : "View Step Playback"}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Playback Viewer */}
      {showPlayback && recording && (
        <Card variant="layer">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <VideoCamera size={16} />
              Step-by-Step Playback
            </CardTitle>
            <CardDescription>
              Navigate through the test execution frame by frame. Click on any step to jump to that part.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <PlaybackViewer
              recording={recording}
              stepStatuses={stepStatuses}
              showStepPanel={true}
            />
          </CardContent>
        </Card>
      )}

      {/* Steps Detail */}
      <Card variant="layer">
        <CardHeader>
          <CardTitle className="text-sm">Step Results</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {currentExecution.steps.map((step, index) => (
              <div
                key={step.stepId}
                className={`flex items-center justify-between p-3 rounded-sm ${
                  step.status === "passed"
                    ? "bg-success/10"
                    : step.status === "failed" || step.status === "error"
                      ? "bg-error/10"
                      : "bg-bg-200"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono text-fg-300 w-6">
                    {index + 1}.
                  </span>
                  <div>
                    <p className="text-sm font-medium">{step.description}</p>
                    <p className="text-xs text-fg-300">
                      {step.action} • {step.duration_ms}ms
                    </p>
                    {step.error && (
                      <p className="text-xs text-error mt-1">{step.error}</p>
                    )}
                  </div>
                </div>
                <StepStatusBadge status={step.status} />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Run Again Button */}
      <div className="flex justify-center">
        <Button variant="outline" onClick={onReset}>
          <ArrowsClockwise size={16} className="mr-2" />
          Run Again
        </Button>
      </div>
    </div>
  );
}

// ============================================================================
// Main Flow Page Content
// ============================================================================

function FlowPageContent() {
  const {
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
  } = useFlow();

  const [view, setView] = React.useState<"setup" | "execution" | "results">(
    "setup"
  );

  // Load configs on mount
  React.useEffect(() => {
    loadConfigs();
  }, [loadConfigs]);

  // Switch to execution view when execution starts
  React.useEffect(() => {
    if (isExecuting) {
      setView("execution");
    }
  }, [isExecuting]);

  // Switch to results view when execution completes
  React.useEffect(() => {
    if (
      currentExecution?.status &&
      ["passed", "failed", "error"].includes(currentExecution.status) &&
      !isExecuting
    ) {
      setView("results");
    }
  }, [currentExecution?.status, isExecuting]);

  // Format flow name for display
  const formatFlowName = (flowId: string) => {
    const parts = flowId.split("/");
    const name = parts[parts.length - 1];
    return name
      .split("-")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  return (
    <div className="min-h-screen bg-bg text-fg">
      {/* Header */}
      <header className="border-b border-border">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/" className="text-fg-300 hover:text-fg">
              <ArrowLeft size={20} />
            </Link>
            <h1 className="font-mono text-lg font-medium tracking-wider">
              IT Automation Tests
            </h1>
          </div>

          <div className="flex items-center gap-2">
            {view !== "setup" && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setView("setup")}
              >
                New Test
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="container mx-auto px-4 py-8">
        {executionError && (
          <div className="mb-4 p-4 bg-error/10 border border-error/30 rounded-sm text-error">
            {executionError}
          </div>
        )}

        {/* Setup View */}
        {view === "setup" && (
          <div className="max-w-2xl mx-auto space-y-6">
            <Card variant="layer">
              <CardHeader>
                <CardTitle>Test Configuration</CardTitle>
                <CardDescription>
                  Select a flow and configure the test environment
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-6">
                {isLoadingConfigs ? (
                  <div className="flex items-center justify-center py-8">
                    <CircleNotch className="animate-spin text-accent" size={24} />
                    <span className="ml-2 text-fg-300">Loading configs...</span>
                  </div>
                ) : (
                  <>
                    {/* Flow selection */}
                    <ConfigSelector
                      label="Flow"
                      icon={<FlowArrow size={16} />}
                      options={configs.flows}
                      value={selectedFlow}
                      onChange={(v) => v && selectFlow(v)}
                      formatOption={formatFlowName}
                    />

                    {/* Flow path display */}
                    {selectedFlow && (
                      <div className="p-3 bg-bg-200 rounded-sm">
                        <p className="text-xs font-mono text-fg-300">
                          configs/flows/{selectedFlow}.yaml
                        </p>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {/* Persona selection */}
                      <ConfigSelector
                        label="Persona"
                        icon={<User size={16} />}
                        options={configs.personas}
                        value={selectedPersona}
                        onChange={selectPersona}
                        showAllOption
                      />

                      {/* Network selection */}
                      <ConfigSelector
                        label="Network"
                        icon={<WifiHigh size={16} />}
                        options={configs.networks}
                        value={selectedNetwork}
                        onChange={selectNetwork}
                        showAllOption
                      />

                      {/* Device selection */}
                      <ConfigSelector
                        label="Device"
                        icon={<Desktop size={16} />}
                        options={configs.devices}
                        value={selectedDevice}
                        onChange={selectDevice}
                        showAllOption
                      />
                    </div>

                    {/* Test info */}
                    <div className="p-4 bg-bg-200 rounded-sm space-y-2">
                      <p className="text-sm text-fg-300">
                        This will run the selected flow in an E2B sandbox.
                        {(!selectedPersona || !selectedNetwork || !selectedDevice) && (
                          <span className="text-accent">
                            {" "}Selecting &ldquo;All&rdquo; will run all permutations for that category.
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-fg-300">
                        The test uses Claude to execute steps and verify
                        results.
                        {(!selectedPersona || !selectedNetwork || !selectedDevice) && (
                          <span className="block mt-1">
                            Total test runs: {
                              (selectedPersona ? 1 : configs.personas.length || 1) *
                              (selectedNetwork ? 1 : configs.networks.length || 1) *
                              (selectedDevice ? 1 : configs.devices.length || 1)
                            }
                          </span>
                        )}
                      </p>
                    </div>

                    {/* Execute button */}
                    <Button
                      className="w-full"
                      onClick={() => executeTest()}
                      disabled={!selectedFlow || isExecuting}
                      loading={isExecuting}
                    >
                      <Play size={16} className="mr-2" />
                      Run Test
                    </Button>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Execution View */}
        {view === "execution" && <ExecutionView />}

        {/* Results View */}
        {view === "results" && <ResultsView onReset={() => setView("setup")} />}
      </main>
    </div>
  );
}

// ============================================================================
// Export
// ============================================================================

export default function FlowPage() {
  return (
    <FlowProvider>
      <FlowPageContent />
    </FlowProvider>
  );
}
