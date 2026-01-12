"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { FlowRecording, FlowRecordingFrame } from "@/types/flow";
import { PlaybackController } from "@/lib/flow/recorder";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  FastForward,
  Rewind,
  CaretLeft,
  CaretRight,
  List,
  ArrowsOutSimple,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { StepTimeline, StepInfo, extractStepInfoFromRecording } from "./step-timeline";

interface PlaybackViewerProps {
  recording: FlowRecording;
  stepStatuses?: Map<string, StepInfo["status"]>;
  className?: string;
  showStepPanel?: boolean;
  onStepChange?: (stepId: string, stepName: string) => void;
}

export function PlaybackViewer({
  recording,
  stepStatuses,
  className,
  showStepPanel = true,
  onStepChange,
}: PlaybackViewerProps) {
  const [currentFrame, setCurrentFrame] = React.useState<FlowRecordingFrame | null>(
    recording.frames[0] || null
  );
  const [currentIndex, setCurrentIndex] = React.useState(0);
  const [isPlaying, setIsPlaying] = React.useState(false);
  const [playbackSpeed, setPlaybackSpeed] = React.useState(1);
  const [showSteps, setShowSteps] = React.useState(showStepPanel);
  const [isFullscreen, setIsFullscreen] = React.useState(false);
  const controllerRef = React.useRef<PlaybackController | null>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);

  // Extract step info from recording
  const steps = React.useMemo(
    () => extractStepInfoFromRecording(recording, stepStatuses),
    [recording, stepStatuses]
  );

  React.useEffect(() => {
    const controller = new PlaybackController(recording);
    controller.setOnFrameChange((frame, index) => {
      setCurrentFrame(frame);
      setCurrentIndex(index);

      // Notify step change
      if (onStepChange && frame.stepId) {
        onStepChange(frame.stepId, frame.stepName);
      }
    });
    controllerRef.current = controller;

    return () => {
      controller.pause();
    };
  }, [recording, onStepChange]);

  // Handle fullscreen changes
  React.useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  const handlePlay = () => {
    if (controllerRef.current) {
      if (isPlaying) {
        controllerRef.current.pause();
      } else {
        controllerRef.current.play(playbackSpeed);
      }
      setIsPlaying(!isPlaying);
    }
  };

  const handlePrevious = () => {
    controllerRef.current?.previous();
    setIsPlaying(false);
    controllerRef.current?.pause();
  };

  const handleNext = () => {
    controllerRef.current?.next();
    setIsPlaying(false);
    controllerRef.current?.pause();
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const index = parseInt(e.target.value, 10);
    controllerRef.current?.seekTo(index);
    setIsPlaying(false);
    controllerRef.current?.pause();
  };

  const handleSpeedChange = (speed: number) => {
    setPlaybackSpeed(speed);
    if (isPlaying && controllerRef.current) {
      controllerRef.current.pause();
      controllerRef.current.play(speed);
    }
  };

  const handleStepClick = (step: StepInfo) => {
    controllerRef.current?.seekTo(step.startFrameIndex);
    setIsPlaying(false);
    controllerRef.current?.pause();
  };

  const handlePreviousStep = () => {
    const currentStepIndex = steps.findIndex(
      (s) => s.stepId === currentFrame?.stepId
    );
    if (currentStepIndex > 0) {
      handleStepClick(steps[currentStepIndex - 1]);
    }
  };

  const handleNextStep = () => {
    const currentStepIndex = steps.findIndex(
      (s) => s.stepId === currentFrame?.stepId
    );
    if (currentStepIndex < steps.length - 1) {
      handleStepClick(steps[currentStepIndex + 1]);
    }
  };

  const handleFullscreen = async () => {
    if (!containerRef.current) return;

    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else {
      await containerRef.current.requestFullscreen();
    }
  };

  const formatTime = (ms: number): string => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
  };

  if (!recording.frames.length) {
    return (
      <div className={cn("flex items-center justify-center h-64 text-fg-300", className)}>
        No recording data available
      </div>
    );
  }

  const currentStepIndex = steps.findIndex((s) => s.stepId === currentFrame?.stepId);

  return (
    <div
      ref={containerRef}
      className={cn(
        "flex rounded-sm border border-border overflow-hidden",
        isFullscreen ? "bg-bg" : "",
        className
      )}
    >
      {/* Main player area */}
      <div className={cn("flex-1 flex flex-col", showSteps ? "border-r border-border" : "")}>
        {/* Screenshot view */}
        <div className="relative aspect-video bg-bg-200 flex-shrink-0">
          {currentFrame?.screenshot ? (
            <img
              src={`data:image/png;base64,${currentFrame.screenshot}`}
              alt={`Frame ${currentIndex + 1}`}
              className="w-full h-full object-contain"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-fg-300">
              No screenshot
            </div>
          )}

          {/* Overlay info */}
          <div className="absolute top-2 left-2 flex items-center gap-2">
            {/* Step indicator */}
            {currentFrame && (
              <div className="px-2 py-1 rounded-sm bg-bg/80 backdrop-blur-sm">
                <span className="font-mono text-xs text-fg-300">
                  Step {currentStepIndex + 1}/{steps.length}: {currentFrame.stepName}
                </span>
              </div>
            )}
          </div>

          {/* Fullscreen button */}
          <Button
            variant="ghost"
            size="iconSm"
            className="absolute top-2 right-2 bg-bg/80 backdrop-blur-sm"
            onClick={handleFullscreen}
            title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
          >
            <ArrowsOutSimple size={16} />
          </Button>
        </div>

        {/* Controls */}
        <div className="p-4 border-t border-border space-y-4">
          {/* Timeline slider with step markers */}
          <div className="relative">
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs text-fg-300 w-12">
                {formatTime(currentFrame?.timestamp || 0)}
              </span>
              <div className="flex-1 relative">
                {/* Step markers on timeline */}
                <div className="absolute inset-0 flex">
                  {steps.map((step) => {
                    const startPercent =
                      (step.startFrameIndex / (recording.frames.length - 1)) * 100;
                    return (
                      <div
                        key={step.stepId}
                        className="absolute h-full w-0.5 bg-fg-300/30 z-10"
                        style={{ left: `${startPercent}%` }}
                        title={step.stepName}
                      />
                    );
                  })}
                </div>
                <input
                  type="range"
                  min={0}
                  max={recording.frames.length - 1}
                  value={currentIndex}
                  onChange={handleSeek}
                  className="w-full h-2 bg-bg-200 rounded-sm appearance-none cursor-pointer accent-accent relative z-20"
                />
              </div>
              <span className="font-mono text-xs text-fg-300 w-12 text-right">
                {formatTime(recording.totalDuration)}
              </span>
            </div>
          </div>

          {/* Playback controls */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1">
              {/* Step navigation */}
              <Button
                variant="ghost"
                size="iconSm"
                onClick={handlePreviousStep}
                disabled={currentStepIndex <= 0}
                title="Previous step"
              >
                <CaretLeft size={16} weight="bold" />
              </Button>

              {/* Frame navigation */}
              <Button
                variant="ghost"
                size="iconSm"
                onClick={() => controllerRef.current?.seekTo(0)}
                title="Go to start"
              >
                <Rewind size={16} />
              </Button>
              <Button
                variant="ghost"
                size="iconSm"
                onClick={handlePrevious}
                title="Previous frame"
              >
                <SkipBack size={16} />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={handlePlay}
                title={isPlaying ? "Pause" : "Play"}
              >
                {isPlaying ? <Pause size={18} /> : <Play size={18} />}
              </Button>
              <Button
                variant="ghost"
                size="iconSm"
                onClick={handleNext}
                title="Next frame"
              >
                <SkipForward size={16} />
              </Button>
              <Button
                variant="ghost"
                size="iconSm"
                onClick={() => controllerRef.current?.seekTo(recording.frames.length - 1)}
                title="Go to end"
              >
                <FastForward size={16} />
              </Button>

              {/* Step navigation */}
              <Button
                variant="ghost"
                size="iconSm"
                onClick={handleNextStep}
                disabled={currentStepIndex >= steps.length - 1}
                title="Next step"
              >
                <CaretRight size={16} weight="bold" />
              </Button>
            </div>

            {/* Speed controls */}
            <div className="flex items-center gap-1">
              {[0.5, 1, 2].map((speed) => (
                <Button
                  key={speed}
                  variant={playbackSpeed === speed ? "accent" : "ghost"}
                  size="sm"
                  onClick={() => handleSpeedChange(speed)}
                >
                  {speed}x
                </Button>
              ))}
            </div>

            {/* Frame counter & step toggle */}
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs text-fg-300">
                {currentIndex + 1} / {recording.frames.length}
              </span>
              <Button
                variant={showSteps ? "accent" : "ghost"}
                size="iconSm"
                onClick={() => setShowSteps(!showSteps)}
                title="Toggle step panel"
              >
                <List size={16} />
              </Button>
            </div>
          </div>

          {/* Current action/reasoning */}
          {(currentFrame?.action || currentFrame?.reasoning) && (
            <div className="space-y-2 text-sm">
              {currentFrame.action && (
                <div className="p-2 bg-bg-200 rounded-sm">
                  <span className="font-mono text-xs text-fg-300">Action:</span>
                  <pre className="mt-1 text-xs overflow-x-auto">
                    {JSON.stringify(currentFrame.action, null, 2)}
                  </pre>
                </div>
              )}
              {currentFrame.reasoning && (
                <div className="p-2 bg-bg-200 rounded-sm">
                  <span className="font-mono text-xs text-fg-300">Reasoning:</span>
                  <p className="mt-1 text-fg-300">{currentFrame.reasoning}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Step panel */}
      {showSteps && (
        <div className="w-80 flex-shrink-0 p-4 overflow-y-auto bg-bg-100">
          <StepTimeline
            recording={recording}
            steps={steps}
            currentStepId={currentFrame?.stepId || null}
            currentFrameIndex={currentIndex}
            onStepClick={handleStepClick}
          />
        </div>
      )}
    </div>
  );
}
