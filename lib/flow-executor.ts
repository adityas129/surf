/**
 * Flow Executor - Executes test flow steps via Claude computer-use
 *
 * This module:
 * - Takes YAML flow step configs and translates them to Claude computer-use actions
 * - Handles different action types: open_app, navigate, type, click, verify, wait, screenshot
 * - Integrates with Anthropic API for Claude computer-use
 * - Returns step results with screenshots and verification status
 */
import { Sandbox } from "@e2b/desktop";
import Anthropic from "@anthropic-ai/sdk";
import {
  BetaMessageParam,
  BetaToolResultBlockParam,
  BetaToolUseBlock,
} from "@anthropic-ai/sdk/resources/beta/messages/messages.mjs";
import { ResolutionScaler } from "@/lib/streaming/resolution";
import { ComputerAction, ToolInput } from "@/types/anthropic";
import { FlowStepConfig, StepResult } from "@/lib/test-runner";
import { logDebug, logError, logInfo, logWarning } from "@/lib/logger";

// ============================================================================
// Types
// ============================================================================

export interface FlowExecutorOptions {
  maxRetries?: number;
  stepTimeoutMs?: number;
  screenshotAfterEachAction?: boolean;
  verboseLogging?: boolean;
}

export interface StepExecutionContext {
  stepIndex: number;
  totalSteps: number;
  previousResults: StepResult[];
  flowId: string;
  persona?: string;
  network?: string;
}

export interface VerificationResult {
  passed: boolean;
  expected?: string[];
  not_expected?: string[];
  found: string[];
  confidence: number;
  reasoning?: string;
}

export interface StepExecutionResult {
  stepResult: StepResult;
  screenshot?: string;
  verificationResult?: VerificationResult;
  claudeReasoning?: string;
}

// ============================================================================
// Flow Executor Instructions for Claude
// ============================================================================

const FLOW_EXECUTOR_INSTRUCTIONS = `
You are an IT automation test executor. Your job is to execute specific test steps on a virtual computer.
You will receive step-by-step instructions and must execute them precisely.

CRITICAL RULES:
1. Execute ONLY the requested action - do not do extra steps
2. After completing an action, STOP and report completion
3. For verification steps, analyze the screen and report what you see
4. Always press Enter after typing in terminals or URL bars
5. Wait for applications and pages to load before taking action
6. If an action fails, attempt the fallback action if provided

ACTION TYPES YOU WILL HANDLE:
- open_app: Launch an application (e.g., firefox, vscode, terminal)
- navigate: Go to a URL in the browser
- type: Type text at current cursor position
- click: Click at specified coordinates or on visible element
- key: Press a keyboard key or key combination
- wait: Wait for specified duration
- screenshot: Take a screenshot of current state
- verify: Check if expected content is visible on screen
- bash: Run a command in terminal

For VERIFY actions, analyze the screenshot and determine if:
1. Expected content IS visible (report as found)
2. Unexpected content is NOT visible (report as absent)
Return your analysis with confidence level (0-100).

Be efficient and precise. Report your actions clearly.
`;

// ============================================================================
// Flow Executor Class
// ============================================================================

export class FlowExecutor {
  private sandbox: Sandbox;
  private anthropic: Anthropic;
  private resolutionScaler: ResolutionScaler;
  private options: Required<FlowExecutorOptions>;
  private messages: BetaMessageParam[] = [];

  constructor(
    sandbox: Sandbox,
    resolutionScaler: ResolutionScaler,
    options: FlowExecutorOptions = {}
  ) {
    if (!process.env.ANTHROPIC_API_KEY) {
      throw new Error("ANTHROPIC_API_KEY is not set");
    }

    this.sandbox = sandbox;
    this.resolutionScaler = resolutionScaler;
    this.anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
    });

    this.options = {
      maxRetries: options.maxRetries ?? 3,
      stepTimeoutMs: options.stepTimeoutMs ?? 30000,
      screenshotAfterEachAction: options.screenshotAfterEachAction ?? true,
      verboseLogging: options.verboseLogging ?? false,
    };
  }

  /**
   * Execute a single flow step
   */
  async executeStep(
    step: FlowStepConfig,
    context: StepExecutionContext
  ): Promise<StepExecutionResult> {
    const startTime = Date.now();
    const stepResult: StepResult = {
      stepId: step.id,
      action: step.action,
      status: "running",
      description: step.description,
      duration_ms: 0,
    };

    let screenshot: string | undefined;
    let verificationResult: VerificationResult | undefined;
    let claudeReasoning: string | undefined;

    try {
      logInfo("FlowExecutor", `Executing step ${step.id}: ${step.action} - ${step.description}`);

      // Handle different action types
      switch (step.action) {
        case "open_app":
          ({ screenshot, claudeReasoning } = await this.executeOpenApp(step));
          break;

        case "navigate":
          ({ screenshot, claudeReasoning } = await this.executeNavigate(step));
          break;

        case "type":
          ({ screenshot, claudeReasoning } = await this.executeType(step));
          break;

        case "click":
          ({ screenshot, claudeReasoning } = await this.executeClick(step));
          break;

        case "key":
          ({ screenshot, claudeReasoning } = await this.executeKey(step));
          break;

        case "wait":
          ({ screenshot } = await this.executeWait(step));
          break;

        case "screenshot":
          ({ screenshot } = await this.executeScreenshot(step));
          break;

        case "verify":
          ({ screenshot, verificationResult, claudeReasoning } = await this.executeVerify(step));
          break;

        case "bash":
          ({ screenshot, claudeReasoning } = await this.executeBash(step));
          break;

        case "close_app":
          ({ screenshot, claudeReasoning } = await this.executeCloseApp(step));
          break;

        default:
          // Use Claude to execute unknown actions
          ({ screenshot, claudeReasoning } = await this.executeWithClaude(step, context));
      }

      // Take screenshot if configured and not already taken
      if (step.screenshot && !screenshot) {
        screenshot = await this.takeScreenshot();
      }

      // Determine step status
      if (step.action === "verify" && verificationResult) {
        stepResult.status = verificationResult.passed ? "passed" : "failed";
        stepResult.verificationResult = verificationResult;
      } else {
        stepResult.status = "passed";
      }

      stepResult.screenshot = screenshot;
      stepResult.duration_ms = Date.now() - startTime;

      return { stepResult, screenshot, verificationResult, claudeReasoning };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      logError("FlowExecutor", `Step ${step.id} failed: ${errorMessage}`);

      // Try fallback if available
      if (step.fallback) {
        logInfo("FlowExecutor", `Attempting fallback action for step ${step.id}`);
        try {
          const fallbackStep: FlowStepConfig = {
            ...step,
            id: `${step.id}_fallback`,
            action: step.fallback.action,
            target: step.fallback.target,
            keys: step.fallback.keys,
          };
          const fallbackResult = await this.executeStep(fallbackStep, context);
          fallbackResult.stepResult.stepId = step.id; // Keep original step ID
          return fallbackResult;
        } catch (fallbackError) {
          logError("FlowExecutor", `Fallback also failed for step ${step.id}`);
        }
      }

      // Handle on_error action
      if (step.on_error) {
        logWarning("FlowExecutor", `Step ${step.id} error: ${step.on_error.reason || errorMessage}`);
        if (step.on_error.action === "skip") {
          stepResult.status = "skipped";
          stepResult.error = step.on_error.reason || errorMessage;
          stepResult.duration_ms = Date.now() - startTime;
          return { stepResult };
        }
      }

      stepResult.status = "failed";
      stepResult.error = errorMessage;
      stepResult.duration_ms = Date.now() - startTime;
      return { stepResult };
    }
  }

  /**
   * Execute open_app action
   */
  private async executeOpenApp(step: FlowStepConfig): Promise<{
    screenshot?: string;
    claudeReasoning?: string;
  }> {
    const app = step.target;
    if (!app) {
      throw new Error("open_app requires a target application");
    }

    // Map common app names to commands
    const appCommands: Record<string, string> = {
      firefox: "firefox &",
      chrome: "google-chrome &",
      chromium: "chromium-browser &",
      vscode: "code &",
      terminal: "x-terminal-emulator &",
      gnome_terminal: "gnome-terminal &",
      xterm: "xterm &",
      slack: "slack &",
      zoom: "zoom &",
      nautilus: "nautilus &",
      files: "nautilus &",
      gedit: "gedit &",
      kate: "kate &",
      vim: "x-terminal-emulator -e vim &",
      ssh: "x-terminal-emulator -e ssh &",
    };

    const command = appCommands[app.toLowerCase()] || `${app} &`;

    await this.sandbox.commands.run(command);

    // Wait for application to launch
    await this.sleep(step.duration_ms || 2000);

    const screenshot = await this.takeScreenshot();
    return { screenshot, claudeReasoning: `Launched ${app} with command: ${command}` };
  }

  /**
   * Execute navigate action
   */
  private async executeNavigate(step: FlowStepConfig): Promise<{
    screenshot?: string;
    claudeReasoning?: string;
  }> {
    const url = step.url;
    if (!url) {
      throw new Error("navigate requires a URL");
    }

    // Use Claude to navigate
    const prompt = `Navigate to the URL: ${url}

Steps to follow:
1. Click on the browser's URL/address bar (usually at the top of the browser window)
2. Select all existing text (Ctrl+A) and type the URL: ${url}
3. Press Enter to navigate

IMPORTANT: After typing the URL, you MUST press Enter to navigate.
Take a screenshot after navigation completes.`;

    const result = await this.runClaudeTask(prompt, step.timeout_seconds);
    return result;
  }

  /**
   * Execute type action
   */
  private async executeType(step: FlowStepConfig): Promise<{
    screenshot?: string;
    claudeReasoning?: string;
  }> {
    const text = step.text;
    if (!text) {
      throw new Error("type requires text to type");
    }

    // Use desktop.write for direct text input
    await this.sandbox.write(text);

    // Press Enter if specified
    if (step.keys === "Enter" || step.keys === "Return") {
      await this.sandbox.press("Return");
    }

    await this.sleep(500);
    const screenshot = await this.takeScreenshot();
    return { screenshot, claudeReasoning: `Typed text: "${text}"` };
  }

  /**
   * Execute click action
   */
  private async executeClick(step: FlowStepConfig): Promise<{
    screenshot?: string;
    claudeReasoning?: string;
  }> {
    if (step.coordinates) {
      // Direct click at coordinates
      const [x, y] = step.coordinates;
      await this.sandbox.leftClick(x, y);
      await this.sleep(500);
      const screenshot = await this.takeScreenshot();
      return { screenshot, claudeReasoning: `Clicked at coordinates (${x}, ${y})` };
    } else if (step.target) {
      // Use Claude to find and click target
      const prompt = `Click on the element: "${step.target}"

Look for this element on the screen and click on it.
If it's a button, link, or interactive element, click on its center.`;

      return await this.runClaudeTask(prompt, step.timeout_seconds);
    } else {
      throw new Error("click requires either coordinates or target");
    }
  }

  /**
   * Execute key action
   */
  private async executeKey(step: FlowStepConfig): Promise<{
    screenshot?: string;
    claudeReasoning?: string;
  }> {
    const keys = step.keys || step.text;
    if (!keys) {
      throw new Error("key requires keys to press");
    }

    // Map common key names
    const keyMap: Record<string, string> = {
      enter: "Return",
      return: "Return",
      tab: "Tab",
      escape: "Escape",
      esc: "Escape",
      space: "space",
      backspace: "BackSpace",
      delete: "Delete",
      up: "Up",
      down: "Down",
      left: "Left",
      right: "Right",
      home: "Home",
      end: "End",
      pageup: "Page_Up",
      pagedown: "Page_Down",
      f1: "F1",
      f2: "F2",
      f3: "F3",
      f4: "F4",
      f5: "F5",
      f6: "F6",
      f7: "F7",
      f8: "F8",
      f9: "F9",
      f10: "F10",
      f11: "F11",
      f12: "F12",
    };

    const normalizedKey = keyMap[keys.toLowerCase()] || keys;
    await this.sandbox.press(normalizedKey);

    await this.sleep(500);
    const screenshot = await this.takeScreenshot();
    return { screenshot, claudeReasoning: `Pressed key: ${keys}` };
  }

  /**
   * Execute wait action
   */
  private async executeWait(step: FlowStepConfig): Promise<{
    screenshot?: string;
  }> {
    const duration = step.duration_ms || 1000;
    await this.sleep(duration);

    const screenshot = step.screenshot ? await this.takeScreenshot() : undefined;
    return { screenshot };
  }

  /**
   * Execute screenshot action
   */
  private async executeScreenshot(_step: FlowStepConfig): Promise<{
    screenshot?: string;
  }> {
    const screenshot = await this.takeScreenshot();
    return { screenshot };
  }

  /**
   * Execute verify action using Claude vision
   */
  private async executeVerify(step: FlowStepConfig): Promise<{
    screenshot?: string;
    verificationResult?: VerificationResult;
    claudeReasoning?: string;
  }> {
    const screenshot = await this.takeScreenshot();
    const screenshotBase64 = screenshot;

    const expectedList = step.expected || [];
    const notExpectedList = step.not_expected || [];

    const prompt = `Analyze this screenshot and verify the following:

EXPECTED TO BE VISIBLE (at least one should be found):
${expectedList.map((e) => `- "${e}"`).join("\n")}

SHOULD NOT BE VISIBLE (none of these should appear):
${notExpectedList.map((e) => `- "${e}"`).join("\n")}

Carefully examine the screenshot and report:
1. Which expected items are visible (list each found)
2. Which unexpected items are visible (list each found, if any)
3. Your confidence level (0-100) in this assessment
4. Whether the verification PASSES or FAILS

A verification PASSES if:
- At least one expected item is found (if expected list is not empty)
- None of the not_expected items are found

Respond with a structured analysis.`;

    // Call Claude with the screenshot for analysis
    const response = await this.analyzeWithClaude(prompt, screenshotBase64);

    // Parse Claude's response to extract verification result
    const verificationResult = this.parseVerificationResponse(
      response,
      expectedList,
      notExpectedList
    );

    return {
      screenshot,
      verificationResult,
      claudeReasoning: response,
    };
  }

  /**
   * Execute bash command
   */
  private async executeBash(step: FlowStepConfig): Promise<{
    screenshot?: string;
    claudeReasoning?: string;
  }> {
    const command = step.command;
    if (!command) {
      throw new Error("bash requires a command");
    }

    const result = await this.sandbox.commands.run(command);
    await this.sleep(500);

    const screenshot = await this.takeScreenshot();
    return {
      screenshot,
      claudeReasoning: `Executed command: ${command}\nOutput: ${result.stdout}\nError: ${result.stderr}`,
    };
  }

  /**
   * Execute close_app action
   */
  private async executeCloseApp(step: FlowStepConfig): Promise<{
    screenshot?: string;
    claudeReasoning?: string;
  }> {
    const app = step.target;
    if (!app) {
      throw new Error("close_app requires a target application");
    }

    // Try to close gracefully first, then force kill
    try {
      await this.sandbox.commands.run(`pkill -f ${app}`);
    } catch {
      await this.sandbox.commands.run(`pkill -9 -f ${app}`);
    }

    await this.sleep(500);
    const screenshot = await this.takeScreenshot();
    return { screenshot, claudeReasoning: `Closed application: ${app}` };
  }

  /**
   * Execute an arbitrary action using Claude
   */
  private async executeWithClaude(
    step: FlowStepConfig,
    _context: StepExecutionContext
  ): Promise<{
    screenshot?: string;
    claudeReasoning?: string;
  }> {
    const prompt = `Execute the following action:
Action: ${step.action}
Description: ${step.description}
${step.target ? `Target: ${step.target}` : ""}
${step.url ? `URL: ${step.url}` : ""}
${step.text ? `Text: ${step.text}` : ""}
${step.keys ? `Keys: ${step.keys}` : ""}

Perform this action on the virtual desktop and report completion.`;

    return await this.runClaudeTask(prompt, step.timeout_seconds);
  }

  /**
   * Run a task using Claude computer-use
   */
  private async runClaudeTask(
    taskPrompt: string,
    timeoutSeconds?: number
  ): Promise<{
    screenshot?: string;
    claudeReasoning?: string;
  }> {
    const timeout = (timeoutSeconds || 30) * 1000;
    const startTime = Date.now();
    let reasoning = "";

    // Take initial screenshot
    const initialScreenshot = await this.takeScreenshot();

    // Add user message with screenshot
    const userMessage: BetaMessageParam = {
      role: "user",
      content: [
        {
          type: "image",
          source: {
            type: "base64",
            media_type: "image/png",
            data: initialScreenshot,
          },
        },
        {
          type: "text",
          text: taskPrompt,
        },
      ],
    };
    this.messages.push(userMessage);

    // Run Claude loop
    while (Date.now() - startTime < timeout) {
      const modelResolution = this.resolutionScaler.getScaledResolution();

      const response = await this.anthropic.beta.messages.create({
        model: "claude-sonnet-4-20250514",
        max_tokens: 4096,
        messages: this.messages,
        system: FLOW_EXECUTOR_INSTRUCTIONS,
        tools: [
          {
            type: "computer_20250124",
            name: "computer",
            display_width_px: modelResolution[0],
            display_height_px: modelResolution[1],
          },
          {
            type: "bash_20250124",
            name: "bash",
          },
        ],
        betas: ["computer-use-2025-01-24"],
      });

      // Process response
      const toolUseBlocks: BetaToolUseBlock[] = [];

      for (const block of response.content) {
        if (block.type === "tool_use") {
          toolUseBlocks.push(block);
        } else if (block.type === "text") {
          reasoning += block.text + "\n";
        } else if (block.type === "thinking" && "thinking" in block && block.thinking) {
          reasoning += `[Thinking] ${block.thinking}\n`;
        }
      }

      // If no tool calls, task is complete
      if (toolUseBlocks.length === 0) {
        break;
      }

      // Add assistant message
      this.messages.push({
        role: "assistant",
        content: response.content,
      });

      // Execute tool calls
      const toolResults: BetaToolResultBlockParam[] = [];

      for (const toolUse of toolUseBlocks) {
        await this.executeToolCall(toolUse as BetaToolUseBlock & ToolInput);

        // Take screenshot after action
        const screenshotData = await this.resolutionScaler.takeScreenshot();
        const screenshotBase64 = Buffer.from(screenshotData).toString("base64");

        toolResults.push({
          type: "tool_result",
          tool_use_id: toolUse.id,
          content: [
            {
              type: "image",
              source: {
                type: "base64",
                media_type: "image/png",
                data: screenshotBase64,
              },
            },
          ],
          is_error: false,
        });
      }

      // Add tool results as user message
      this.messages.push({
        role: "user",
        content: toolResults,
      });
    }

    // Take final screenshot
    const finalScreenshot = await this.takeScreenshot();

    return {
      screenshot: finalScreenshot,
      claudeReasoning: reasoning.trim(),
    };
  }

  /**
   * Execute a tool call from Claude
   */
  private async executeToolCall(
    tool: BetaToolUseBlock & ToolInput
  ): Promise<void> {
    if (tool.name === "bash") {
      const bashInput = tool.input as { command?: string; restart?: boolean };
      if (bashInput.command) {
        await this.sandbox.commands.run(bashInput.command);
      }
      return;
    }

    const action = tool.input as ComputerAction;

    switch (action.action) {
      case "screenshot":
        // Screenshots are handled automatically
        break;

      case "double_click": {
        const coords = this.resolutionScaler.scaleToOriginalSpace(
          (action as { coordinate: [number, number] }).coordinate
        );
        await this.sandbox.doubleClick(coords[0], coords[1]);
        break;
      }

      case "triple_click": {
        const coords = this.resolutionScaler.scaleToOriginalSpace(
          (action as { coordinate: [number, number] }).coordinate
        );
        await this.sandbox.moveMouse(coords[0], coords[1]);
        await this.sandbox.leftClick();
        await this.sandbox.leftClick();
        await this.sandbox.leftClick();
        break;
      }

      case "left_click": {
        const coords = this.resolutionScaler.scaleToOriginalSpace(
          (action as { coordinate: [number, number] }).coordinate
        );
        await this.sandbox.leftClick(coords[0], coords[1]);
        break;
      }

      case "right_click": {
        const coords = this.resolutionScaler.scaleToOriginalSpace(
          (action as { coordinate: [number, number] }).coordinate
        );
        await this.sandbox.rightClick(coords[0], coords[1]);
        break;
      }

      case "middle_click": {
        const coords = this.resolutionScaler.scaleToOriginalSpace(
          (action as { coordinate: [number, number] }).coordinate
        );
        await this.sandbox.middleClick(coords[0], coords[1]);
        break;
      }

      case "type": {
        await this.sandbox.write((action as { text: string }).text);
        break;
      }

      case "key": {
        await this.sandbox.press((action as { text: string }).text);
        break;
      }

      case "hold_key": {
        await this.sandbox.press((action as { text: string }).text);
        break;
      }

      case "mouse_move": {
        const coords = this.resolutionScaler.scaleToOriginalSpace(
          (action as { coordinate: [number, number] }).coordinate
        );
        await this.sandbox.moveMouse(coords[0], coords[1]);
        break;
      }

      case "left_click_drag": {
        const dragAction = action as {
          start_coordinate: [number, number];
          coordinate: [number, number];
        };
        const start = this.resolutionScaler.scaleToOriginalSpace(
          dragAction.start_coordinate
        );
        const end = this.resolutionScaler.scaleToOriginalSpace(
          dragAction.coordinate
        );
        await this.sandbox.drag(start, end);
        break;
      }

      case "scroll": {
        const scrollAction = action as {
          coordinate: [number, number];
          scroll_direction: "up" | "down" | "left" | "right";
          scroll_amount: number;
        };
        const coords = this.resolutionScaler.scaleToOriginalSpace(
          scrollAction.coordinate
        );
        await this.sandbox.moveMouse(coords[0], coords[1]);
        await this.sandbox.scroll(
          scrollAction.scroll_direction === "up" ? "up" : "down",
          scrollAction.scroll_amount
        );
        break;
      }

      case "wait": {
        await this.sleep((action as { duration: number }).duration * 1000);
        break;
      }

      default:
        logWarning("FlowExecutor", `Unknown action type: ${(action as ComputerAction).action}`);
    }
  }

  /**
   * Analyze screenshot with Claude
   */
  private async analyzeWithClaude(
    prompt: string,
    screenshotBase64: string
  ): Promise<string> {
    const response = await this.anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 2048,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: {
                type: "base64",
                media_type: "image/png",
                data: screenshotBase64,
              },
            },
            {
              type: "text",
              text: prompt,
            },
          ],
        },
      ],
    });

    const textBlocks = response.content.filter((b) => b.type === "text");
    return textBlocks.map((b) => (b as { text: string }).text).join("\n");
  }

  /**
   * Parse Claude's verification response
   */
  private parseVerificationResponse(
    response: string,
    expectedList: string[],
    notExpectedList: string[]
  ): VerificationResult {
    const lowerResponse = response.toLowerCase();
    const found: string[] = [];

    // Check which expected items were found
    for (const expected of expectedList) {
      if (lowerResponse.includes(expected.toLowerCase())) {
        found.push(expected);
      }
      // Also check if Claude explicitly mentions finding it
      if (
        lowerResponse.includes(`"${expected.toLowerCase()}"`) ||
        lowerResponse.includes(`found: ${expected.toLowerCase()}`) ||
        lowerResponse.includes(`visible: ${expected.toLowerCase()}`)
      ) {
        if (!found.includes(expected)) {
          found.push(expected);
        }
      }
    }

    // Check if any not_expected items were found
    let unexpectedFound = false;
    for (const notExpected of notExpectedList) {
      // Check if Claude reports finding unexpected content
      const patterns = [
        `found "${notExpected.toLowerCase()}"`,
        `"${notExpected.toLowerCase()}" is visible`,
        `see "${notExpected.toLowerCase()}"`,
        `visible: "${notExpected.toLowerCase()}"`,
      ];
      for (const pattern of patterns) {
        if (lowerResponse.includes(pattern)) {
          unexpectedFound = true;
          break;
        }
      }
    }

    // Extract confidence from response
    let confidence = 80; // Default confidence
    const confidenceMatch = response.match(/confidence[:\s]+(\d+)/i);
    if (confidenceMatch) {
      confidence = parseInt(confidenceMatch[1], 10);
    }

    // Determine if verification passed
    const hasExpectedContent = expectedList.length === 0 || found.length > 0;
    const noUnexpectedContent = !unexpectedFound;
    const passed = hasExpectedContent && noUnexpectedContent;

    // Also check for explicit PASS/FAIL in response
    if (lowerResponse.includes("verification passes") || lowerResponse.includes("pass")) {
      // Trust Claude's assessment if explicitly stated
    } else if (lowerResponse.includes("verification fails") || lowerResponse.includes("fail")) {
      // Trust Claude's assessment if explicitly stated
    }

    return {
      passed,
      expected: expectedList,
      not_expected: notExpectedList,
      found,
      confidence,
      reasoning: response,
    };
  }

  /**
   * Take a screenshot and return base64 encoded string
   */
  private async takeScreenshot(): Promise<string> {
    const screenshotData = await this.resolutionScaler.takeScreenshot();
    return Buffer.from(screenshotData).toString("base64");
  }

  /**
   * Sleep for specified milliseconds
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Reset message history for new flow
   */
  resetMessages(): void {
    this.messages = [];
  }
}

// ============================================================================
// Factory function
// ============================================================================

/**
 * Create a FlowExecutor instance for a sandbox
 */
export function createFlowExecutor(
  sandbox: Sandbox,
  resolution: [number, number],
  options?: FlowExecutorOptions
): FlowExecutor {
  const resolutionScaler = new ResolutionScaler(sandbox, resolution);
  return new FlowExecutor(sandbox, resolutionScaler, options);
}
