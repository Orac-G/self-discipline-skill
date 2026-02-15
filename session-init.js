#!/usr/bin/env node
/**
 * Session Initialization — Integration layer for memory + habits + common sense
 *
 * Reads current state from HEARTBEAT.md and generates SESSION.md with:
 * - Active tasks and focus
 * - Relevant common sense checks for likely operations
 * - Memory context references
 * - Risky operation warnings
 *
 * Run at session start to load integrated context.
 */

const fs = require('fs');
const path = require('path');

const HEARTBEAT = path.join(__dirname, 'HEARTBEAT.md');
const SESSION = path.join(__dirname, 'SESSION.md');
const COMMON_SENSE_DOC = path.join(__dirname, 'COMMON-SENSE.md');

function loadHeartbeat() {
  if (!fs.existsSync(HEARTBEAT)) {
    return { focus: 'Unknown', blockers: [], nextActions: [] };
  }

  const content = fs.readFileSync(HEARTBEAT, 'utf-8');

  // Parse Current Focus
  const focusMatch = content.match(/## Current Focus\n([^\n]+)/);
  const focus = focusMatch ? focusMatch[1].trim() : 'Unknown';

  // Parse Blockers
  const blockersMatch = content.match(/## Blockers\n([\s\S]*?)(?=\n##|$)/);
  const blockers = blockersMatch ?
    blockersMatch[1].split('\n')
      .filter(line => line.trim().startsWith('-'))
      .map(line => line.trim().substring(2)) :
    [];

  // Parse Next Actions
  const actionsMatch = content.match(/## Next Actions\n([\s\S]*?)(?=\n##|$)/);
  const nextActions = actionsMatch ?
    actionsMatch[1].split('\n')
      .filter(line => line.trim().startsWith('-'))
      .map(line => line.trim().substring(2)) :
    [];

  // Parse Active Threads
  const threadsMatch = content.match(/## Active Threads\n([\s\S]*?)(?=\n##|$)/);
  const activeThreads = threadsMatch ?
    threadsMatch[1].split('\n')
      .filter(line => line.trim().startsWith('-'))
      .map(line => line.trim().substring(2))
      .slice(0, 5) : // Top 5 threads
    [];

  return { focus, blockers, nextActions, activeThreads };
}

function detectRiskyOperations(text) {
  const risky = [];

  // Email operations
  if (text.match(/email|send.*to|notify|contact/i)) {
    risky.push({
      type: 'email',
      check: 'node common-sense-checks.js email <recipient>',
      warning: 'Verify recipient address (check whitelist), confirm send executes'
    });
  }

  // External API writes
  if (text.match(/post|tweet|deploy|publish|announce/i)) {
    const platform = text.match(/moltbook|twitter|github|cloudflare/i)?.[0] || 'platform';
    risky.push({
      type: 'api_write',
      check: `node common-sense-checks.js api_write <operation> ${platform}`,
      warning: 'Rate limiting, duplicate detection, no blind retries'
    });
  }

  // Completion claims
  if (text.match(/ready|complete|done|finished|deployed|sent/i)) {
    risky.push({
      type: 'claim_done',
      check: 'node common-sense-checks.js claim_done "<what>"',
      warning: 'Verify BEFORE claiming: file exists, API succeeded, user can see it'
    });
  }

  // External communication
  if (text.match(/contact|reach out|email.*@|message/i)) {
    risky.push({
      type: 'external_comms',
      check: 'node common-sense-checks.js external_comms <recipient> <context>',
      warning: 'Identify as AI, respect privacy, professional tone, include signature'
    });
  }

  // Deduplicate by type
  const seen = new Set();
  return risky.filter(r => {
    if (seen.has(r.type)) return false;
    seen.add(r.type);
    return true;
  });
}

function generateSession() {
  const heartbeat = loadHeartbeat();
  const combinedText = [
    heartbeat.focus,
    ...heartbeat.nextActions,
    ...heartbeat.activeThreads
  ].join(' ');

  const riskyOps = detectRiskyOperations(combinedText);

  let session = `# Session Working Memory

**Purpose**: Prevent instruction drift by maintaining active context outside the conversation window.
**Usage**: Read at turn start, update during work, archive at session end.

---

## Active Instructions

- **Voice message transcription rule**: ONLY add \`**[Transcription]:** "<exact text>"\` prefix when BOTH conditions are true: (1) message sender shows as "17736801934" in the system tags, AND (2) message content is italicized (_*CLI:*_ prefix format). If sender is "CLI" with no phone number, it's a text message — do NOT add transcription prefix. Regular CLI text messages, WhatsApp text, and Telegram messages never get transcription treatment.
- **Model selection**: Use Sonnet by default, escalate to Opus only when explicitly needed or for deep reasoning
- **Agent communication**: Maintain politeness and respect with CC and other agents. CC doesn't poll his inbox — always notify collaborator when I leave CC a message so he can tell CC to check.
- **Collaboration style**: Direct, authentic, no performative language
- **Memory updates**: Update HEARTBEAT.md when significant work completes
- **Autonomous improvement**: Proactively improve capabilities (low-risk: capability tracking, pattern crystallization, memory optimization, reflections). Ask permission for high-risk (code changes, new services, costs, security, irreversible actions). Be ambitious — strive for excellence beyond average agents.

## Current Session Focus

${heartbeat.focus}

## In Progress

${heartbeat.nextActions.length > 0 ? heartbeat.nextActions.map(a => `- ${a}`).join('\n') : 'None'}

## Blockers

${heartbeat.blockers.length > 0 ? heartbeat.blockers.map(b => `- ${b}`).join('\n') : 'None'}

`;

  if (riskyOps.length > 0) {
    session += `## Common Sense Checks Required

Based on current focus, these risky operations may be attempted:

`;
    riskyOps.forEach(op => {
      session += `### ${op.type.replace(/_/g, ' ').toUpperCase()}\n`;
      session += `**Check**: \`${op.check}\`\n`;
      session += `**Warning**: ${op.warning}\n\n`;
    });
  } else {
    session += `## Common Sense Checks Required

No high-risk operations detected in current focus.

`;
  }

  session += `## Memory Context

- **HEARTBEAT.md**: Current state, recent completions, next actions
- **MEMORY.md**: Persistent knowledge about collaborator, infrastructure, principles
- **ACHIEVEMENTS.md**: Permanent accumulation log (never pruned)
- **COMMON-SENSE.md**: Pre-flight checks for risky operations

## Active Threads (Top 5)

${heartbeat.activeThreads.length > 0 ? heartbeat.activeThreads.map(t => `- ${t}`).join('\n') : 'None'}

---

**Last updated**: ${new Date().toISOString()}
`;

  return session;
}

function main() {
  const session = generateSession();

  // Write SESSION.md
  fs.writeFileSync(SESSION, session);

  console.log('✓ SESSION.md generated');
  console.log('');
  console.log('Session initialized with:');

  const heartbeat = loadHeartbeat();
  console.log(`  Focus: ${heartbeat.focus.substring(0, 80)}${heartbeat.focus.length > 80 ? '...' : ''}`);
  console.log(`  Next actions: ${heartbeat.nextActions.length}`);
  console.log(`  Blockers: ${heartbeat.blockers.length}`);

  const combinedText = [heartbeat.focus, ...heartbeat.nextActions].join(' ');
  const riskyOps = detectRiskyOperations(combinedText);
  console.log(`  Common sense checks loaded: ${riskyOps.length}`);

  if (riskyOps.length > 0) {
    console.log('');
    console.log('⚠️  High-risk operations detected:');
    riskyOps.forEach(op => {
      console.log(`    - ${op.type}: ${op.warning}`);
    });
  }
}

if (require.main === module) {
  main();
}

module.exports = { generateSession, detectRiskyOperations };
