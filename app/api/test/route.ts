/**
 * Test API Route - Trigger IT automation test execution
 *
 * POST /api/test - Execute a test with specified flow, persona, network, and device
 * GET /api/test - List available flows, personas, networks, and devices
 *
 * Example POST request:
 * {
 *   "flow": "security/block-gambling",
 *   "persona": "engineer",
 *   "network": "corporate",
 *   "device": "linux-desktop"
 * }
 */
import { NextResponse } from "next/server";
import {
  TestRunner,
  TestRequest,
  TestSSEEvent,
  TestSSEEventType,
  ConfigLoader,
} from "@/lib/test-runner";
import { DEFAULT_RESOLUTION } from "@/lib/config";
import { logError, logInfo } from "@/lib/logger";

// Allow long-running requests for test execution
export const maxDuration = 600;

// Validate test request
interface ValidationResult {
  valid: boolean;
  errors: string[];
}

function validateTestRequest(body: unknown): ValidationResult {
  const errors: string[] = [];

  if (!body || typeof body !== "object") {
    return { valid: false, errors: ["Request body must be a JSON object"] };
  }

  const request = body as Record<string, unknown>;

  // Flow is required
  if (!request.flow) {
    errors.push("Missing required field: flow");
  } else if (typeof request.flow !== "string") {
    errors.push("Field 'flow' must be a string");
  }

  // Persona is optional but must be a string if provided
  if (request.persona !== undefined && typeof request.persona !== "string") {
    errors.push("Field 'persona' must be a string");
  }

  // Network is optional but must be a string if provided
  if (request.network !== undefined && typeof request.network !== "string") {
    errors.push("Field 'network' must be a string");
  }

  // Device is optional but must be a string if provided
  if (request.device !== undefined && typeof request.device !== "string") {
    errors.push("Field 'device' must be a string");
  }

  // Parallel is optional but must be a positive number
  if (request.parallel !== undefined) {
    if (typeof request.parallel !== "number" || request.parallel < 1) {
      errors.push("Field 'parallel' must be a positive number");
    }
  }

  // Resolution is optional but must be [number, number]
  if (request.resolution !== undefined) {
    if (
      !Array.isArray(request.resolution) ||
      request.resolution.length !== 2 ||
      typeof request.resolution[0] !== "number" ||
      typeof request.resolution[1] !== "number"
    ) {
      errors.push("Field 'resolution' must be an array of two numbers [width, height]");
    }
  }

  return { valid: errors.length === 0, errors };
}

// Format SSE event for streaming
function formatSSE(event: TestSSEEvent): string {
  return `data: ${JSON.stringify(event)}\n\n`;
}

/**
 * POST /api/test - Execute a test
 *
 * Request body:
 * - flow: string (required) - Flow path, e.g., "security/block-gambling"
 * - persona: string (optional) - Persona ID, e.g., "engineer"
 * - network: string (optional) - Network ID, e.g., "corporate"
 * - device: string (optional) - Device ID, e.g., "linux-desktop"
 * - parallel: number (optional) - Number of parallel sandboxes
 * - resolution: [number, number] (optional) - Screen resolution
 *
 * Response: SSE stream of test events
 */
export async function POST(request: Request) {
  const abortController = new AbortController();

  // Handle client disconnect
  request.signal.addEventListener("abort", () => {
    abortController.abort();
  });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON in request body" },
      { status: 400 }
    );
  }

  // Validate request
  const validation = validateTestRequest(body);
  if (!validation.valid) {
    return NextResponse.json(
      { error: "Validation failed", details: validation.errors },
      { status: 400 }
    );
  }

  const requestBody = body as Record<string, unknown>;

  // Check if configs exist before starting
  const configLoader = new ConfigLoader();

  try {
    // Verify flow exists
    const flowPath = requestBody.flow as string;
    configLoader.loadFlow(flowPath);
  } catch (error) {
    return NextResponse.json(
      { error: `Flow not found: ${requestBody.flow}` },
      { status: 404 }
    );
  }

  // Verify persona if provided
  if (requestBody.persona) {
    try {
      configLoader.loadPersona(requestBody.persona as string);
    } catch {
      return NextResponse.json(
        { error: `Persona not found: ${requestBody.persona}` },
        { status: 404 }
      );
    }
  }

  // Verify network if provided
  if (requestBody.network) {
    try {
      configLoader.loadNetwork(requestBody.network as string);
    } catch {
      return NextResponse.json(
        { error: `Network not found: ${requestBody.network}` },
        { status: 404 }
      );
    }
  }

  // Verify device if provided
  if (requestBody.device) {
    try {
      configLoader.loadDevice(requestBody.device as string);
    } catch {
      return NextResponse.json(
        { error: `Device not found: ${requestBody.device}` },
        { status: 404 }
      );
    }
  }

  // Build test request
  const testRequest: TestRequest = {
    flow: requestBody.flow as string,
    persona: requestBody.persona as string | undefined,
    network: requestBody.network as string | undefined,
    device: requestBody.device as string | undefined,
    parallel: requestBody.parallel as number | undefined,
    resolution: (requestBody.resolution as [number, number]) || DEFAULT_RESOLUTION,
  };

  logInfo("TestAPI", `Starting test: ${testRequest.flow}`);

  // Create test runner
  const testRunner = new TestRunner({
    maxParallel: testRequest.parallel || 4,
    resolution: testRequest.resolution,
  });

  // Create SSE stream
  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder();

      try {
        // Run test and stream events
        for await (const event of testRunner.runTest(testRequest)) {
          // Check for abort
          if (abortController.signal.aborted) {
            testRunner.abort();
            const abortEvent: TestSSEEvent = {
              type: TestSSEEventType.ERROR,
              data: { error: "Test aborted by client" },
              timestamp: new Date(),
            };
            controller.enqueue(encoder.encode(formatSSE(abortEvent)));
            break;
          }

          controller.enqueue(encoder.encode(formatSSE(event)));
        }
      } catch (error) {
        logError("TestAPI", `Test execution error: ${error}`);
        const errorEvent: TestSSEEvent = {
          type: TestSSEEventType.ERROR,
          data: {
            error: error instanceof Error ? error.message : "Test execution failed",
          },
          timestamp: new Date(),
        };
        controller.enqueue(encoder.encode(formatSSE(errorEvent)));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}

/**
 * GET /api/test - List available configs
 *
 * Query params:
 * - type: "flows" | "personas" | "networks" | "devices" | "all" (default: "all")
 *
 * Response: JSON with available configurations
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") || "all";

  const configLoader = new ConfigLoader();

  try {
    const response: Record<string, unknown> = {};

    if (type === "flows" || type === "all") {
      response.flows = configLoader.listFlows();
    }

    if (type === "personas" || type === "all") {
      response.personas = configLoader.listPersonas();
    }

    if (type === "networks" || type === "all") {
      response.networks = configLoader.listNetworks();
    }

    if (type === "devices" || type === "all") {
      response.devices = configLoader.listDevices();
    }

    return NextResponse.json(response);
  } catch (error) {
    logError("TestAPI", `Failed to list configs: ${error}`);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to list configs" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/test - Abort running tests (not implemented yet)
 *
 * This would require tracking active test runners globally
 */
export async function DELETE() {
  return NextResponse.json(
    { error: "Not implemented. Use client disconnect to abort tests." },
    { status: 501 }
  );
}
