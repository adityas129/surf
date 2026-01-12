/**
 * Test Playback API - Get recording data for step-by-step playback
 *
 * GET /api/test/playback/[runId]/[testId] - Get playback data for a specific test
 */
import { NextResponse } from "next/server";
import { recordingStorage } from "@/lib/flow/recorder";
import * as fs from "fs";
import * as path from "path";

/**
 * GET /api/test/playback/[runId]/[testId] - Get playback recording
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ runId: string; testId: string }> }
) {
  const { runId, testId } = await params;

  // Try to get recording from in-memory storage first
  const recording = await recordingStorage.get(runId, testId);

  if (recording) {
    return NextResponse.json({
      recording,
      source: "memory",
    });
  }

  // Fall back to disk-based results
  const resultsDir = path.join(process.cwd(), "results");

  // Find the result file by scanning the results directory
  try {
    if (!fs.existsSync(resultsDir)) {
      return NextResponse.json(
        { error: "No results directory found" },
        { status: 404 }
      );
    }

    // Scan for the test result
    const timestamps = fs.readdirSync(resultsDir).filter((f) => {
      const fullPath = path.join(resultsDir, f);
      return fs.statSync(fullPath).isDirectory();
    });

    for (const timestamp of timestamps.reverse()) {
      // Check newest first
      const timestampDir = path.join(resultsDir, timestamp);
      const testDirs = fs.readdirSync(timestampDir).filter((f) => {
        const fullPath = path.join(timestampDir, f);
        return fs.statSync(fullPath).isDirectory();
      });

      for (const testDir of testDirs) {
        const resultPath = path.join(timestampDir, testDir, "result.json");
        if (fs.existsSync(resultPath)) {
          const resultData = JSON.parse(fs.readFileSync(resultPath, "utf-8"));

          if (resultData.testId === testId) {
            // Build a recording from the stored screenshots
            const screenshotsDir = path.join(
              timestampDir,
              testDir,
              "screenshots"
            );
            const frames = [];

            if (fs.existsSync(screenshotsDir)) {
              const screenshotFiles = fs
                .readdirSync(screenshotsDir)
                .filter((f) => f.endsWith(".png"))
                .sort();

              for (let i = 0; i < screenshotFiles.length; i++) {
                const screenshotFile = screenshotFiles[i];
                const screenshotPath = path.join(screenshotsDir, screenshotFile);
                const screenshotData = fs.readFileSync(screenshotPath);
                const base64 = screenshotData.toString("base64");

                // Parse step info from filename (format: 001-step-id.png)
                const match = screenshotFile.match(/^(\d+)-(.+)\.png$/);
                const stepId = match ? match[2] : screenshotFile;
                const frameIndex = match ? parseInt(match[1], 10) : i;

                // Find step info from result
                const stepResult = resultData.steps?.find(
                  (s: { stepId: string }) => s.stepId === stepId
                );

                frames.push({
                  frameId: `${testId}-frame-${frameIndex}`,
                  timestamp: frameIndex * 1000, // Approximate 1s per frame
                  screenshot: base64,
                  stepId: stepId,
                  stepName: stepResult?.description || stepId,
                });
              }
            }

            // Build step boundaries
            const stepBoundaries = [];
            let currentStep = "";
            let stepStart = 0;

            for (let i = 0; i < frames.length; i++) {
              const frame = frames[i];
              if (frame.stepId !== currentStep) {
                if (currentStep) {
                  stepBoundaries.push({
                    stepId: currentStep,
                    startTime: stepStart,
                    endTime: frame.timestamp,
                  });
                }
                currentStep = frame.stepId;
                stepStart = frame.timestamp;
              }
            }

            // Close last step
            if (currentStep && frames.length > 0) {
              stepBoundaries.push({
                stepId: currentStep,
                startTime: stepStart,
                endTime: frames[frames.length - 1].timestamp + 1000,
              });
            }

            const diskRecording = {
              permutationId: testId,
              frames,
              totalDuration:
                frames.length > 0
                  ? frames[frames.length - 1].timestamp + 1000
                  : 0,
              stepBoundaries,
            };

            return NextResponse.json({
              recording: diskRecording,
              source: "disk",
              testResult: resultData,
            });
          }
        }
      }
    }

    return NextResponse.json(
      { error: "Recording not found" },
      { status: 404 }
    );
  } catch (error) {
    console.error("Error loading playback data:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load recording" },
      { status: 500 }
    );
  }
}
