#!/usr/bin/env node
/**
 * Discipline Tracker — Ensures common sense checks actually get run
 *
 * Tracks the meta-habit: "Run the check before the risky operation"
 *
 * Usage:
 *   node discipline-tracker.js check_ran email
 *   node discipline-tracker.js operation_done email john.t.whelan@gmail.com
 *   node discipline-tracker.js stats
 */

const fs = require('fs');
const path = require('path');

const DISCIPLINE_LOG = path.join(__dirname, '.discipline-log.jsonl');
const DISCIPLINE_STATE = path.join(__dirname, '.discipline-state.json');

function loadState() {
  if (!fs.existsSync(DISCIPLINE_STATE)) {
    return {
      email: { consecutive: 0, total: 0, failures: 0 },
      api_write: { consecutive: 0, total: 0, failures: 0 },
      claim_done: { consecutive: 0, total: 0, failures: 0 },
      external_comms: { consecutive: 0, total: 0, failures: 0 }
    };
  }
  return JSON.parse(fs.readFileSync(DISCIPLINE_STATE, 'utf-8'));
}

function saveState(state) {
  fs.writeFileSync(DISCIPLINE_STATE, JSON.stringify(state, null, 2));
}

function logEntry(entry) {
  fs.appendFileSync(DISCIPLINE_LOG, JSON.stringify(entry) + '\n');
}

function checkRan(type) {
  const entry = {
    timestamp: new Date().toISOString(),
    event: 'check_ran',
    type: type
  };
  logEntry(entry);
  console.log(`✓ Check recorded: ${type} at ${entry.timestamp}`);
}

function operationDone(type, details) {
  const now = new Date();
  const fiveMinutesAgo = new Date(now - 5 * 60 * 1000);

  // Read recent log entries
  if (!fs.existsSync(DISCIPLINE_LOG)) {
    recordFailure(type, 'No checks ever run');
    return;
  }

  const logs = fs.readFileSync(DISCIPLINE_LOG, 'utf-8')
    .split('\n')
    .filter(l => l.trim())
    .map(l => JSON.parse(l));

  // Find most recent check of this type
  const recentCheck = logs
    .filter(e => e.event === 'check_ran' && e.type === type)
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))[0];

  if (!recentCheck) {
    recordFailure(type, 'No check found before operation');
    return;
  }

  const checkTime = new Date(recentCheck.timestamp);
  if (checkTime < fiveMinutesAgo) {
    recordFailure(type, `Check too old (${Math.round((now - checkTime) / 1000 / 60)} minutes ago)`);
    return;
  }

  // Success — check was run recently
  recordSuccess(type, details);
}

function recordSuccess(type, details) {
  const state = loadState();

  if (!state[type]) {
    state[type] = { consecutive: 0, total: 0, failures: 0 };
  }

  state[type].consecutive++;
  state[type].total++;

  const entry = {
    timestamp: new Date().toISOString(),
    event: 'discipline_success',
    type: type,
    details: details,
    consecutive: state[type].consecutive
  };
  logEntry(entry);

  saveState(state);

  console.log(`✓ Discipline SUCCESS: ${type}`);
  console.log(`  Consecutive: ${state[type].consecutive}`);
  console.log(`  ${details || ''}`);

  if (state[type].consecutive === 20) {
    console.log(`\n🎯 MILESTONE: "${type}" discipline is now automatic (20 consecutive successes)\n`);
  }
}

function recordFailure(type, reason) {
  const state = loadState();

  if (!state[type]) {
    state[type] = { consecutive: 0, total: 0, failures: 0 };
  }

  const previousConsecutive = state[type].consecutive;
  state[type].consecutive = 0;
  state[type].failures++;

  const entry = {
    timestamp: new Date().toISOString(),
    event: 'discipline_failure',
    type: type,
    reason: reason,
    lost_streak: previousConsecutive
  };
  logEntry(entry);

  saveState(state);

  console.log(`✗ DISCIPLINE FAILURE: ${type}`);
  console.log(`  Reason: ${reason}`);
  console.log(`  Lost streak: ${previousConsecutive}`);
  console.log(`  Total failures: ${state[type].failures}`);
  console.log(`\n  ⚠️  Skipped the check before acting — broke discipline pattern\n`);
}

function showStats() {
  const state = loadState();

  console.log('DISCIPLINE STATISTICS\n');

  Object.keys(state).forEach(type => {
    const stats = state[type];
    const successRate = stats.total > 0 ?
      ((stats.total / (stats.total + stats.failures)) * 100).toFixed(1) :
      0;
    const isAutomatic = stats.consecutive >= 20;

    console.log(`${type}:`);
    console.log(`  Consecutive successes: ${stats.consecutive}${isAutomatic ? ' ✓ AUTOMATIC' : ''}`);
    console.log(`  Total successes: ${stats.total}`);
    console.log(`  Total failures: ${stats.failures}`);
    console.log(`  Success rate: ${successRate}%`);
    console.log('');
  });

  // Show recent activity
  if (fs.existsSync(DISCIPLINE_LOG)) {
    const logs = fs.readFileSync(DISCIPLINE_LOG, 'utf-8')
      .split('\n')
      .filter(l => l.trim())
      .map(l => JSON.parse(l))
      .slice(-10);

    console.log('RECENT ACTIVITY (last 10):');
    logs.forEach(entry => {
      const time = new Date(entry.timestamp).toLocaleTimeString();
      if (entry.event === 'check_ran') {
        console.log(`  ${time} ✓ check: ${entry.type}`);
      } else if (entry.event === 'discipline_success') {
        console.log(`  ${time} ✓ success: ${entry.type} (streak: ${entry.consecutive})`);
      } else if (entry.event === 'discipline_failure') {
        console.log(`  ${time} ✗ FAILED: ${entry.type} - ${entry.reason}`);
      }
    });
  }
}

function reset(type) {
  const state = loadState();
  if (state[type]) {
    state[type] = { consecutive: 0, total: 0, failures: 0 };
    saveState(state);
    console.log(`Reset discipline tracker for: ${type}`);
  } else {
    console.log(`Unknown type: ${type}`);
  }
}

// CLI
const command = process.argv[2];

if (command === 'check_ran') {
  const type = process.argv[3];
  if (!type) {
    console.error('Usage: discipline-tracker.js check_ran <type>');
    process.exit(1);
  }
  checkRan(type);

} else if (command === 'operation_done') {
  const type = process.argv[3];
  const details = process.argv.slice(4).join(' ');
  if (!type) {
    console.error('Usage: discipline-tracker.js operation_done <type> [details]');
    process.exit(1);
  }
  operationDone(type, details);

} else if (command === 'stats') {
  showStats();

} else if (command === 'reset') {
  const type = process.argv[3];
  if (!type) {
    console.error('Usage: discipline-tracker.js reset <type>');
    process.exit(1);
  }
  reset(type);

} else {
  console.log('Discipline Tracker — Ensures checks get run before risky operations\n');
  console.log('Usage:');
  console.log('  check_ran <type>              - Record that a check was run');
  console.log('  operation_done <type> [details] - Verify check ran, record success/failure');
  console.log('  stats                         - Show discipline statistics');
  console.log('  reset <type>                  - Reset tracker for a specific type\n');
  console.log('Types: email, api_write, claim_done, external_comms\n');
  console.log('Example workflow:');
  console.log('  1. node common-sense-checks.js email john@example.com');
  console.log('  2. node discipline-tracker.js check_ran email');
  console.log('  3. node send-email.js john@example.com "Subject" "Body"');
  console.log('  4. node discipline-tracker.js operation_done email "sent to john@example.com"');
  process.exit(1);
}
