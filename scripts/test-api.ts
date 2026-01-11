/**
 * Integration Test Script for IT Automation Testing Platform
 *
 * This script validates that the API endpoints work correctly.
 * Run with: npx tsx scripts/test-api.ts
 */

const BASE_URL = process.env.API_URL || 'http://localhost:3000';

interface TestResult {
  name: string;
  passed: boolean;
  error?: string;
}

const results: TestResult[] = [];

function logResult(name: string, passed: boolean, error?: string) {
  results.push({ name, passed, error });
  const status = passed ? '✅' : '❌';
  console.log(`${status} ${name}${error ? `: ${error}` : ''}`);
}

async function testGETConfigs() {
  console.log('\n📋 Testing GET /api/test - List configurations');

  try {
    const response = await fetch(`${BASE_URL}/api/test?type=all`);
    const data = await response.json();

    // Check response structure
    if (!data.flows || !data.personas || !data.networks || !data.devices) {
      logResult('GET configs response structure', false, 'Missing required fields');
      return;
    }

    // Check for expected flows
    const expectedFlows = [
      'security/block-gambling',
      'security/block-sensitive-print',
      'general/zoom-screenshare-draw',
      'general/slack-upload-image',
      'engineer/vscode-run-push',
      'engineer/jira-resolve-ticket',
      'sales/airplane-wifi-gmail',
      'sales/sfdc-access',
      'support/ssh-customer-env'
    ];

    const hasAllFlows = expectedFlows.every(flow => data.flows.includes(flow));
    logResult('GET configs - all flows available', hasAllFlows,
      hasAllFlows ? undefined : `Missing flows. Got: ${data.flows.join(', ')}`);

    // Check personas
    const hasPersonas = data.personas.includes('engineer') && data.personas.includes('sales');
    logResult('GET configs - personas available', hasPersonas,
      hasPersonas ? undefined : `Expected engineer and sales personas`);

    // Check networks
    const hasNetworks = data.networks.includes('corporate') && data.networks.includes('airplane-wifi');
    logResult('GET configs - networks available', hasNetworks,
      hasNetworks ? undefined : `Expected corporate and airplane-wifi networks`);

    // Check devices
    const hasDevices = data.devices.includes('linux-desktop');
    logResult('GET configs - devices available', hasDevices,
      hasDevices ? undefined : `Expected linux-desktop device`);

  } catch (error) {
    logResult('GET configs', false, `Request failed: ${error}`);
  }
}

async function testPOSTValidation() {
  console.log('\n📋 Testing POST /api/test - Request validation');

  try {
    // Test missing flow
    const noFlowResponse = await fetch(`${BASE_URL}/api/test`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    });
    logResult('POST validation - missing flow rejected', noFlowResponse.status === 400);

    // Test invalid flow
    const invalidFlowResponse = await fetch(`${BASE_URL}/api/test`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ flow: 'nonexistent/flow' })
    });
    logResult('POST validation - invalid flow rejected', invalidFlowResponse.status === 404);

    // Test invalid persona
    const invalidPersonaResponse = await fetch(`${BASE_URL}/api/test`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ flow: 'security/block-gambling', persona: 'nonexistent' })
    });
    logResult('POST validation - invalid persona rejected', invalidPersonaResponse.status === 404);

    // Test invalid network
    const invalidNetworkResponse = await fetch(`${BASE_URL}/api/test`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ flow: 'security/block-gambling', network: 'nonexistent' })
    });
    logResult('POST validation - invalid network rejected', invalidNetworkResponse.status === 404);

  } catch (error) {
    logResult('POST validation', false, `Request failed: ${error}`);
  }
}

async function testPOSTExecution() {
  console.log('\n📋 Testing POST /api/test - Test execution (SSE streaming)');

  try {
    const response = await fetch(`${BASE_URL}/api/test`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        flow: 'security/block-gambling',
        persona: 'engineer',
        network: 'corporate'
      })
    });

    // Check response is SSE
    const contentType = response.headers.get('content-type');
    logResult('POST execution - returns SSE stream', contentType?.includes('text/event-stream') || false);

    // Read the stream and check for expected events
    const reader = response.body?.getReader();
    if (!reader) {
      logResult('POST execution - stream readable', false, 'No response body');
      return;
    }

    const decoder = new TextDecoder();
    let fullText = '';
    let hasRunStarted = false;
    let hasRunCompleted = false;

    // Read all events (with timeout)
    const timeout = setTimeout(() => {
      reader.cancel();
    }, 30000);

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        fullText += decoder.decode(value, { stream: true });
      }
    } finally {
      clearTimeout(timeout);
    }

    // Parse events
    const events = fullText.split('\n\n')
      .filter(line => line.startsWith('data: '))
      .map(line => {
        try {
          return JSON.parse(line.replace('data: ', ''));
        } catch {
          return null;
        }
      })
      .filter(Boolean);

    hasRunStarted = events.some(e => e.type === 'run_started');
    hasRunCompleted = events.some(e => e.type === 'run_completed');

    logResult('POST execution - run_started event', hasRunStarted);
    logResult('POST execution - run_completed event', hasRunCompleted);

    // Check run_started has expected structure
    const runStarted = events.find(e => e.type === 'run_started');
    if (runStarted) {
      const hasRunId = !!runStarted.runId;
      const hasFlow = runStarted.data?.flow === 'block-gambling';
      const hasPersona = runStarted.data?.persona === 'engineer';
      const hasNetwork = runStarted.data?.network === 'corporate';
      logResult('POST execution - run_started structure', hasRunId && hasFlow && hasPersona && hasNetwork);
    }

    // Check run_completed has expected structure
    const runCompleted = events.find(e => e.type === 'run_completed');
    if (runCompleted) {
      const hasTotalTests = typeof runCompleted.data?.totalTests === 'number';
      const hasDuration = typeof runCompleted.data?.duration_ms === 'number';
      const hasResultsPath = !!runCompleted.data?.resultsPath;
      logResult('POST execution - run_completed structure', hasTotalTests && hasDuration && hasResultsPath);
    }

  } catch (error) {
    logResult('POST execution', false, `Request failed: ${error}`);
  }
}

async function testDELETE() {
  console.log('\n📋 Testing DELETE /api/test - Not implemented');

  try {
    const response = await fetch(`${BASE_URL}/api/test`, {
      method: 'DELETE'
    });
    logResult('DELETE returns 501', response.status === 501);
  } catch (error) {
    logResult('DELETE', false, `Request failed: ${error}`);
  }
}

async function main() {
  console.log('🚀 IT Automation Testing Platform - Integration Tests');
  console.log(`📡 Testing against: ${BASE_URL}`);

  await testGETConfigs();
  await testPOSTValidation();
  await testPOSTExecution();
  await testDELETE();

  // Summary
  console.log('\n📊 Summary');
  console.log('='.repeat(50));
  const passed = results.filter(r => r.passed).length;
  const failed = results.filter(r => !r.passed).length;
  console.log(`Total: ${results.length} tests`);
  console.log(`Passed: ${passed} ✅`);
  console.log(`Failed: ${failed} ❌`);

  if (failed > 0) {
    console.log('\n❌ Failed tests:');
    results.filter(r => !r.passed).forEach(r => {
      console.log(`  - ${r.name}: ${r.error || 'no details'}`);
    });
    process.exit(1);
  } else {
    console.log('\n✅ All tests passed!');
    process.exit(0);
  }
}

main().catch(err => {
  console.error('Test runner failed:', err);
  process.exit(1);
});
