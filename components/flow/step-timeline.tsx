"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { FlowRecording } from "@/types/flow";
import { Check, X, Play, Circle } from "@phosphor-icons/react";

export interface StepInfo {
  stepId: string;
  stepName: string;
  status: "pending" | "running" | "passed" | "failed" | "error" | "skipped";
  startFrameIndex: number;
  endFrameIndex: number;
  startTime: number;
  endTime: number;
  frameCount: number;
}

interface StepTimelineProps {
  recording: FlowRecording;
  steps: StepInfo[];
  currentStepId: string | null;
  currentFrameIndex: number;
  onStepClick: (step: StepInfo) => void;
  className?: string;
}

export function StepTimeline({
  recording,
  steps,
  currentStepId,
  currentFrameIndex,
  onStepClick,
  className,
}: StepTimelineProps) {
  const formatTime = (ms: number): string => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
  };

  const getStatusIcon = (status: StepInfo["status"]) => {
    switch (status) {
      case "passed":
        return <Check size={14} weight="bold" className="text-success" />;
      case "failed":
      case "error":
        return <X size={14} weight="bold" className="text-error" />;
      case "running":
        return <Play size={12} weight="fill" className="text-accent animate-pulse" />;
      default:
        return <Circle size={10} weight="fill" className="text-fg-300" />;
    }
  };

  const getStatusColor = (status: StepInfo["status"], isActive: boolean) => {
    if (isActive) return "border-accent bg-accent/10";
    switch (status) {
      case "passed":
        return "border-success/50 hover:border-success bg-success/5";
      case "failed":
      case "error":
        return "border-error/50 hover:border-error bg-error/5";
      case "running":
        return "border-accent/50 bg-accent/5";
      default:
        return "border-border hover:border-fg-300";
    }
  };

  // Calculate progress within current step
  const currentStep = steps.find((s) => s.stepId === currentStepId);
  const stepProgress = currentStep
    ? ((currentFrameIndex - currentStep.startFrameIndex) /
        Math.max(1, currentStep.endFrameIndex - currentStep.startFrameIndex)) *
      100
    : 0;

  return (
    <div className={cn("space-y-2", className)}>
      {/* Timeline header */}
      <div className="flex items-center justify-between text-xs text-fg-300">
        <span className="font-mono">Steps</span>
        <span className="font-mono">
          {steps.length} step{steps.length !== 1 ? "s" : ""} | {recording.frames.length} frames
        </span>
      </div>

      {/* Step list */}
      <div className="space-y-1.5">
        {steps.map((step, index) => {
          const isActive = step.stepId === currentStepId;
          const isCurrentWithinStep =
            currentFrameIndex >= step.startFrameIndex &&
            currentFrameIndex <= step.endFrameIndex;

          return (
            <button
              key={step.stepId}
              onClick={() => onStepClick(step)}
              className={cn(
                "w-full flex items-center gap-3 p-2.5 rounded-sm border transition-all cursor-pointer text-left",
                getStatusColor(step.status, isActive)
              )}
            >
              {/* Step number */}
              <span className="flex-shrink-0 w-6 h-6 flex items-center justify-center rounded-full bg-bg-200 text-xs font-mono">
                {index + 1}
              </span>

              {/* Step info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium truncate">{step.stepName}</span>
                  {getStatusIcon(step.status)}
                </div>
                <div className="flex items-center gap-2 text-xs text-fg-300 mt-0.5">
                  <span className="font-mono">{formatTime(step.startTime)}</span>
                  <span>-</span>
                  <span className="font-mono">{formatTime(step.endTime)}</span>
                  <span className="text-fg-300/50">|</span>
                  <span>{step.frameCount} frames</span>
                </div>

                {/* Progress bar for active step */}
                {isCurrentWithinStep && (
                  <div className="mt-1.5 h-1 bg-bg-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-accent transition-all duration-100"
                      style={{ width: `${Math.min(100, stepProgress)}%` }}
                    />
                  </div>
                )}
              </div>

              {/* Play indicator */}
              {isActive && (
                <Play
                  size={14}
                  weight="fill"
                  className="flex-shrink-0 text-accent"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Overall timeline bar */}
      <div className="mt-4 pt-3 border-t border-border">
        <div className="flex items-center gap-2 text-xs text-fg-300 mb-2">
          <span className="font-mono">Timeline</span>
          <span className="flex-1 text-right font-mono">
            {formatTime(recording.totalDuration)}
          </span>
        </div>
        <div className="relative h-3 bg-bg-200 rounded-full overflow-hidden">
          {/* Step segments */}
          {steps.map((step, index) => {
            const startPercent = (step.startTime / recording.totalDuration) * 100;
            const widthPercent =
              ((step.endTime - step.startTime) / recording.totalDuration) * 100;

            return (
              <div
                key={step.stepId}
                className={cn(
                  "absolute h-full transition-opacity cursor-pointer",
                  step.status === "passed"
                    ? "bg-success/40 hover:bg-success/60"
                    : step.status === "failed" || step.status === "error"
                      ? "bg-error/40 hover:bg-error/60"
                      : "bg-fg-300/20 hover:bg-fg-300/40"
                )}
                style={{
                  left: `${startPercent}%`,
                  width: `${widthPercent}%`,
                }}
                onClick={() => onStepClick(step)}
                title={`${step.stepName} (${formatTime(step.startTime)} - ${formatTime(step.endTime)})`}
              />
            );
          })}

          {/* Current position marker */}
          {recording.frames[currentFrameIndex] && (
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-accent z-10"
              style={{
                left: `${(recording.frames[currentFrameIndex].timestamp / recording.totalDuration) * 100}%`,
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Extract step info from a FlowRecording
 */
export function extractStepInfoFromRecording(
  recording: FlowRecording,
  stepStatuses?: Map<string, StepInfo["status"]>
): StepInfo[] {
  const steps: StepInfo[] = [];
  const stepMap = new Map<string, { frames: number[]; name: string }>();

  // Group frames by step
  recording.frames.forEach((frame, index) => {
    if (!frame.stepId) return;

    if (!stepMap.has(frame.stepId)) {
      stepMap.set(frame.stepId, { frames: [], name: frame.stepName });
    }
    stepMap.get(frame.stepId)!.frames.push(index);
  });

  // Convert to StepInfo array using stepBoundaries for timing
  recording.stepBoundaries.forEach((boundary) => {
    const stepData = stepMap.get(boundary.stepId);
    if (!stepData) return;

    const frameIndices = stepData.frames;
    if (frameIndices.length === 0) return;

    steps.push({
      stepId: boundary.stepId,
      stepName: stepData.name,
      status: stepStatuses?.get(boundary.stepId) || "passed",
      startFrameIndex: frameIndices[0],
      endFrameIndex: frameIndices[frameIndices.length - 1],
      startTime: boundary.startTime,
      endTime: boundary.endTime,
      frameCount: frameIndices.length,
    });
  });

  return steps;
}
