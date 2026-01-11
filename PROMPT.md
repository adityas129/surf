# Task: Build IT Automation Testing Platform in Surf Fork

Autonomous IT testing platform using E2B Linux sandboxes + Claude computer-use to simulate user workflows and detect IT issues (OS updates, app updates, config changes) before production.

## Agent Instructions

**Be self-sufficient.** If something is missing:
- App not installed? → Download and install it
- No account? → Sign up and create one
- No access? → Register or create test instance
- Missing files? → Create or download them

**Write production code.** No TODOs, no placeholders.

## Requirements

### Infrastructure
- [x] Create `/configs/` directory: `personas/`, `networks/`, `devices/`, `flows/`
- [x] Create `/lib/test-runner.ts` - orchestrates test execution
- [x] Create `/lib/flow-executor.ts` - executes flow steps via Claude computer-use
- [ ] Create `/lib/network-simulator.ts` - applies network rules (iptables, latency)
- [ ] Create `/app/api/test/route.ts` - API endpoint to trigger tests
- [ ] Create `/lib/results-collector.ts` - captures screenshots + pass/fail

### Configs
- [x] `configs/personas/engineer.yaml` - VSCode, terminal, GitHub, Jira
- [x] `configs/personas/sales.yaml` - Browser, Gmail, Salesforce
- [x] `configs/networks/corporate.yaml` - gambling.com blocked, low latency
- [x] `configs/networks/airplane-wifi.yaml` - high latency, captive portal
- [x] `configs/devices/linux-desktop.yaml` - E2B Linux sandbox

### Test Flows
- [x] `configs/flows/security/block-gambling.yaml` - verify gambling.com blocked
- [x] `configs/flows/security/block-sensitive-print.yaml` - verify print blocked for sensitive docs
- [x] `configs/flows/general/zoom-screenshare-draw.yaml` - join Zoom, share screen, draw
- [x] `configs/flows/general/slack-upload-image.yaml` - open Slack, upload image, send
- [x] `configs/flows/engineer/vscode-run-push.yaml` - write code, run locally, push to GitHub
- [x] `configs/flows/engineer/jira-resolve-ticket.yaml` - sign into Jira, resolve ticket
- [x] `configs/flows/sales/airplane-wifi-gmail.yaml` - captive portal → Gmail → send email
- [x] `configs/flows/sales/sfdc-access.yaml` - access Salesforce, verify dashboard
- [x] `configs/flows/support/ssh-customer-env.yaml` - SSH into remote, run diagnostics

## Architecture
```
API (/app/api/test/route.ts)
    │
    ▼
Test Runner (/lib/test-runner.ts)
  - Loads YAML configs
  - Spawns E2B sandboxes (parallel)
  - Collects results
    │
    ├──► [Sandbox 1] ──► Flow Executor (/lib/flow-executor.ts)
    ├──► [Sandbox 2]       - Applies network rules (iptables)
    └──► [Sandbox N]       - Executes steps via Claude computer-use
                           - Captures screenshots per step
```

## Existing Code to Use

- `app/actions.ts` - E2B sandbox creation
- `lib/streaming/anthropic.ts` - Claude computer-use integration
- `lib/streaming/openai.ts` - OpenAI computer-use (alternative)
- `lib/config.ts` - config loading patterns

## Config Schemas

**Persona**
```yaml
id: engineer
apps: [vscode, firefox, terminal, slack]
services: [github, jira]
```

**Network**
```yaml
id: corporate
blocked_domains: [gambling.com, casino.com]
latency_ms: 20
captive_portal: false
```

**Flow**
```yaml
id: block-gambling
steps:
  - action: open_app
    target: firefox
  - action: navigate
    url: https://gambling.com
  - action: verify
    expected: blocked
    not_expected: Welcome
```

## Success Criteria

- [ ] Can execute any flow via API: `POST /api/test {"flow": "security/block-gambling", "persona": "engineer", "network": "corporate"}`
- [ ] Network configs work (gambling.com actually blocked in sandbox)
- [ ] Each test produces: pass/fail, screenshots per step, execution log
- [ ] Can run multiple tests in parallel (separate E2B sandboxes)
- [ ] Results stored in `/results/{timestamp}/{test-id}/`

## Progress Log

### Completed: `/lib/test-runner.ts` (2024-01-11)
Created the main test orchestration module with:
- `ConfigLoader` class for loading YAML configs (personas, networks, devices, flows)
- `TestRunner` class that:
  - Spawns E2B sandboxes in parallel with configurable concurrency
  - Applies network configurations (iptables, latency, blocked domains)
  - Streams test execution events via SSE (Server-Sent Events)
  - Saves results with screenshots to `/results/{timestamp}/{test-id}/`
  - Supports abort/cleanup of running tests
- Full TypeScript types for all config schemas and test results
- SSE event types for real-time test progress streaming

### Completed: `/lib/flow-executor.ts` (2024-01-11)
Created the flow execution module that executes test steps via Claude computer-use:
- `FlowExecutor` class that:
  - Executes individual flow steps (open_app, navigate, type, click, key, wait, screenshot, verify, bash, close_app)
  - Integrates with Claude computer-use API for intelligent action execution
  - Uses `ResolutionScaler` for coordinate translation between model and desktop space
  - Handles verification steps with Claude vision analysis
  - Supports fallback actions and error handling
  - Takes screenshots after each action
- `createFlowExecutor` factory function for easy instantiation
- Full TypeScript types for step execution results and verification
- Added `logInfo` function to logger module

## Next Iteration Should Focus On

Creating `/lib/network-simulator.ts` - applies network rules (iptables, latency). This module should:
1. Apply iptables rules for blocking domains
2. Simulate network latency using tc (traffic control)
3. Configure packet loss and bandwidth throttling
4. Support captive portal simulation
5. Provide DNS configuration