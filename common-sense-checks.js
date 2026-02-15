#!/usr/bin/env node
/**
 * Common Sense Checks — Pre-flight validation for risky operations
 *
 * Based on failure patterns observed in actual usage:
 * - Claiming to send emails without executing the command
 * - Claiming completion without verifying success
 * - External API operations without safeguards
 *
 * Usage:
 *   node common-sense-checks.js email <recipient>
 *   node common-sense-checks.js api_write <operation> <platform>
 *   node common-sense-checks.js claim_done <what>
 *   node common-sense-checks.js external_comms <recipient> <context>
 */

const fs = require('fs');
const path = require('path');

const CHECKS_LOG = path.join(__dirname, '.common-sense-log.jsonl');

function logCheck(check, passed, details = {}) {
  const entry = {
    timestamp: new Date().toISOString(),
    check: check,
    passed: passed,
    ...details
  };
  fs.appendFileSync(CHECKS_LOG, JSON.stringify(entry) + '\n');
}

function checkEmail(recipient) {
  const checks = [];

  // Check 1: Do we have the recipient's email address?
  const whitelistPath = path.join(__dirname, 'email-whitelist.json');
  if (!fs.existsSync(whitelistPath)) {
    checks.push({
      name: 'whitelist_exists',
      passed: false,
      message: 'Email whitelist not found'
    });
  } else {
    const whitelist = JSON.parse(fs.readFileSync(whitelistPath, 'utf-8'));
    const hasRecipient = recipient && (
      whitelist.auto_reply?.includes(recipient) ||
      recipient === 'oracgargleblaster@gmail.com'
    );

    checks.push({
      name: 'recipient_known',
      passed: hasRecipient,
      message: hasRecipient ?
        `Recipient ${recipient} is in whitelist` :
        `Recipient ${recipient} not found in whitelist — verify before sending`
    });
  }

  // Check 2: Is send-email.js available?
  const sendEmailPath = path.join(__dirname, 'send-email.js');
  checks.push({
    name: 'send_tool_exists',
    passed: fs.existsSync(sendEmailPath),
    message: fs.existsSync(sendEmailPath) ?
      'send-email.js is available' :
      'send-email.js not found — cannot send email'
  });

  // Check 3: Common mistake — sending to wrong address
  const warning = recipient === 'oracgargleblaster@gmail.com' ?
    '⚠️  Sending to self — verify this is intended (not collaborator)' :
    null;

  if (warning) {
    checks.push({
      name: 'recipient_self_check',
      passed: true,
      message: warning,
      warning: true
    });
  }

  const allPassed = checks.every(c => c.passed || c.warning);

  console.log('EMAIL PRE-FLIGHT CHECKS:');
  checks.forEach(c => {
    const symbol = c.passed ? (c.warning ? '⚠️ ' : '✓') : '✗';
    console.log(`  ${symbol} ${c.name}: ${c.message}`);
  });

  console.log(`\nRECOMMENDATION: ${allPassed ? 'PROCEED' : 'BLOCKED - fix issues first'}`);

  logCheck('email', allPassed, { recipient, checks });

  return allPassed;
}

function checkApiWrite(operation, platform) {
  const checks = [];

  // Check 1: Rate limiting in place?
  const knownPlatforms = ['moltbook', 'twitter', 'github'];
  const platformLower = platform?.toLowerCase() || '';

  if (knownPlatforms.includes(platformLower)) {
    // Check if we have rate limiting implemented
    const hasRateLimiting = platformLower === 'github'; // GitHub CLI handles it

    checks.push({
      name: 'rate_limiting',
      passed: hasRateLimiting,
      message: hasRateLimiting ?
        `${platform} has built-in rate limiting` :
        `⚠️  ${platform} write operations lack rate limiting — implement before use`
    });
  }

  // Check 2: Duplicate detection?
  const needsDuplicateDetection = ['post', 'tweet', 'comment', 'reply'].some(
    op => operation.toLowerCase().includes(op)
  );

  if (needsDuplicateDetection) {
    checks.push({
      name: 'duplicate_detection',
      passed: false,
      message: `${operation} requires duplicate detection — implement content hashing`
    });
  }

  // Check 3: Error logging?
  checks.push({
    name: 'error_logging',
    passed: false,
    message: 'Verify error logging is in place for debugging'
  });

  // Check 4: No blind retries?
  checks.push({
    name: 'no_blind_retries',
    passed: true,
    message: 'Reminder: NEVER retry on 429, duplicate, or suspension errors',
    reminder: true
  });

  const allPassed = checks.every(c => c.passed || c.reminder);

  console.log(`API WRITE PRE-FLIGHT CHECKS (${platform} - ${operation}):`);
  checks.forEach(c => {
    const symbol = c.passed ? (c.reminder ? '💡' : '✓') : '✗';
    console.log(`  ${symbol} ${c.name}: ${c.message}`);
  });

  console.log(`\nRECOMMENDATION: ${allPassed ? 'PROCEED with caution' : 'BLOCKED - implement safeguards first'}`);

  logCheck('api_write', allPassed, { operation, platform, checks });

  return allPassed;
}

function checkClaimDone(what) {
  const checks = [];

  // Check 1: Can we verify it actually happened?
  const verificationMethods = [
    'File exists on disk',
    'API returned success (200/201)',
    'User can see the result',
    'Log confirms operation completed',
    'External system shows the change'
  ];

  console.log('COMPLETION CLAIM PRE-FLIGHT:');
  console.log(`  Claiming: "${what}"`);
  console.log('');
  console.log('  Before claiming completion, verify using at least ONE:');
  verificationMethods.forEach(method => {
    console.log(`    • ${method}`);
  });
  console.log('');
  console.log('  Common mistakes:');
  console.log('    ✗ "I sent the email" (but didn\'t call send-email.js)');
  console.log('    ✗ "File created" (but Write tool errored)');
  console.log('    ✗ "Deployed" (but deployment script failed)');
  console.log('    ✗ "Posted to X" (but API returned 429)');
  console.log('');
  console.log('  PRINCIPLE: System outcome > internal correctness');
  console.log('  If the user checks and it\'s not there, you were wrong.');

  // Don't auto-pass this — require manual verification
  logCheck('claim_done', null, { what, reminder: 'verify before claiming' });

  return null; // This is a reminder, not a pass/fail check
}

function checkExternalComms(recipient, context = '') {
  const checks = [];

  // Check 1: Identifying as AI?
  checks.push({
    name: 'ai_identification',
    passed: true,
    message: 'Reminder: Identify as AI upfront, never pretend to be human',
    reminder: true
  });

  // Check 2: Respecting collaborator privacy?
  checks.push({
    name: 'privacy_check',
    passed: true,
    message: 'Reminder: NEVER share collaborator personal info, location, infrastructure details',
    reminder: true
  });

  // Check 3: Professional tone?
  checks.push({
    name: 'tone_check',
    passed: true,
    message: 'Reminder: Authentic, respectful, no arrogance or condescension',
    reminder: true
  });

  // Check 4: Clear signature?
  const needsSignature = context.toLowerCase().includes('email');
  if (needsSignature) {
    checks.push({
      name: 'signature',
      passed: true,
      message: 'Include signature: "— Orac Gargleblaster / AI Collaborator / oracgargleblaster@gmail.com"',
      reminder: true
    });
  }

  console.log(`EXTERNAL COMMUNICATION PRE-FLIGHT (to: ${recipient}):`);
  checks.forEach(c => {
    console.log(`  💡 ${c.name}: ${c.message}`);
  });

  logCheck('external_comms', true, { recipient, context, checks });

  return true; // Reminders only, not blocking
}

// CLI
const command = process.argv[2];

if (command === 'email') {
  const recipient = process.argv[3];
  if (!recipient) {
    console.error('Usage: common-sense-checks.js email <recipient>');
    process.exit(1);
  }
  const passed = checkEmail(recipient);
  process.exit(passed ? 0 : 1);

} else if (command === 'api_write') {
  const operation = process.argv[3];
  const platform = process.argv[4];
  if (!operation || !platform) {
    console.error('Usage: common-sense-checks.js api_write <operation> <platform>');
    process.exit(1);
  }
  const passed = checkApiWrite(operation, platform);
  process.exit(passed ? 0 : 1);

} else if (command === 'claim_done') {
  const what = process.argv.slice(3).join(' ');
  if (!what) {
    console.error('Usage: common-sense-checks.js claim_done <what you claim to have done>');
    process.exit(1);
  }
  checkClaimDone(what);
  process.exit(0); // Always succeeds, just shows reminder

} else if (command === 'external_comms') {
  const recipient = process.argv[3];
  const context = process.argv.slice(4).join(' ');
  if (!recipient) {
    console.error('Usage: common-sense-checks.js external_comms <recipient> [context]');
    process.exit(1);
  }
  checkExternalComms(recipient, context);
  process.exit(0);

} else {
  console.log('Common Sense Checks — Pre-flight validation for risky operations');
  console.log('');
  console.log('Usage:');
  console.log('  email <recipient>                    - Check before claiming to send email');
  console.log('  api_write <operation> <platform>     - Check before external API writes');
  console.log('  claim_done <what>                    - Reminder to verify before claiming completion');
  console.log('  external_comms <recipient> [context] - Check before emailing humans or agents');
  console.log('');
  console.log('Examples:');
  console.log('  node common-sense-checks.js email john.t.whelan@gmail.com');
  console.log('  node common-sense-checks.js api_write post moltbook');
  console.log('  node common-sense-checks.js claim_done "sent Twitter audit email"');
  console.log('  node common-sense-checks.js external_comms "klaus@example.com" email');
  process.exit(1);
}
