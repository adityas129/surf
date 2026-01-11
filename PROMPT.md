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
- [ ] Create `/lib/test-runner.ts` - orchestrates test execution
- [ ] Create `/lib/flow-executor.ts` - executes flow steps via Claude computer-use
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
- [ ] `configs/flows/sales/airplane-wifi-gmail.yaml` - captive portal → Gmail → send email
- [ ] `configs/flows/sales/sfdc-access.yaml` - access Salesforce, verify dashboard
- [ ] `configs/flows/support/ssh-customer-env.yaml` - SSH into remote, run diagnostics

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