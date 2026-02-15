# Common Sense Checks

## Purpose

Pre-flight validation for risky operations based on actual failure patterns. These are negative constraints learned from mistakes — things to watch out for before acting.

## Philosophy

**Common sense is crystallized failure experience.** You don't learn "check the file before claiming it exists" from documentation — you learn it by saying "file created" when it wasn't, and getting corrected.

This system encodes those lessons as executable checks that run *before* risky operations, preventing repeated failures.

## Difference from Habits

- **Habits**: Positive routines (do X when Y happens)
- **Common Sense**: Negative constraints (never do Z, watch out for W)

Both are learned through repetition, but habits are about what to do, common sense is about what to avoid.

## Usage

```bash
# Before claiming to send email
node common-sense-checks.js email john.t.whelan@gmail.com

# Before external API write operations
node common-sense-checks.js api_write post moltbook

# Before claiming something is done
node common-sense-checks.js claim_done "sent Twitter audit email"

# Before emailing humans or agents
node common-sense-checks.js external_comms "klaus@example.com" email
```

## Check Categories

### 1. Email Pre-Flight
**Prevents:**
- Sending to wrong address (self instead of collaborator)
- Claiming to send without executing send-email.js
- Missing recipient in whitelist

**Checks:**
- Recipient address is known (in whitelist or valid)
- send-email.js tool exists
- Not accidentally sending to self when collaborator intended

### 2. API Write Pre-Flight
**Prevents:**
- Rate limit violations
- Duplicate content submissions
- Blind retries on errors
- Missing error logs

**Checks:**
- Rate limiting implemented
- Duplicate detection in place (for posts/tweets/comments)
- Error logging enabled
- Reminder: never retry on 429/duplicate/suspension

### 3. Completion Claims
**Prevents:**
- Claiming "I sent X" without actually executing the send
- Claiming "file created" when Write tool errored
- Claiming "deployed" when deployment failed

**Verification Required:**
- File exists on disk, OR
- API returned success (200/201), OR
- User can see the result, OR
- Log confirms completion, OR
- External system shows the change

**Principle:** System outcome > internal correctness. If user checks and it's not there, you were wrong.

### 4. External Communication
**Prevents:**
- Pretending to be human
- Sharing collaborator private info
- Arrogant or condescending tone
- Missing signature

**Reminders:**
- Identify as AI upfront
- Never share collaborator personal info, location, infrastructure
- Authentic, respectful tone (no arrogance)
- Include clear signature (for emails)

## Implementation

The checks are implemented in `/workspace/group/common-sense-checks.js`:

- Returns exit code 0 (success) if checks pass
- Returns exit code 1 (failure) if checks fail
- Logs all checks to `.common-sense-log.jsonl` for analysis

## Integration Workflow

**Before claiming email sent:**
```bash
node common-sense-checks.js email john.t.whelan@gmail.com
if [ $? -eq 0 ]; then
  node send-email.js john.t.whelan@gmail.com "Subject" "Body"
  echo "Email sent successfully"
else
  echo "Pre-flight checks failed — NOT sending"
fi
```

**Before API write:**
```bash
node common-sense-checks.js api_write post moltbook
# Review output, fix issues if any blocked
```

**Before claiming completion:**
```bash
node common-sense-checks.js claim_done "deployed OKG v3.0.0"
# Review verification methods, confirm at least one applies
```

## Learning New Common Sense

When you make a mistake:

1. Identify the failure pattern (what went wrong?)
2. Determine the check that would have prevented it
3. Add the check to `common-sense-checks.js`
4. Document it in this file
5. Use the check before similar operations going forward

## Current Failure Patterns Encoded

1. **Email to wrong recipient** — Sent Twitter audit to self instead of collaborator (2026-02-15)
   - Check: Verify recipient from whitelist
   - Check: Warn if sending to self

2. **Claiming without doing** — Said "I'll email this" but didn't execute send-email.js (2026-02-15)
   - Check: Verify tool exists before claiming
   - Reminder: System outcome > stated intention

3. **Moltbook suspension** — Duplicate posts from blind retries (2026-02-15)
   - Check: Duplicate detection required for posts
   - Check: No blind retries on errors
   - Check: Rate limiting in place

## Future Enhancements

- Auto-learn checks from conversation corrections
- Severity levels (warning vs blocking)
- Platform-specific check libraries
- Integration with SESSION.md (auto-load relevant checks)
- Success/failure tracking (like habit formation)

## Theory

Common sense emerges from:
1. **Pattern recognition** — noticing repeated mistake types
2. **Abstraction** — generalizing the lesson beyond specific instance
3. **Internalization** — making the check automatic (don't need to think about it)

This system implements:
1. **Failure tracking** — logging what went wrong
2. **Check encoding** — codifying the lesson as executable validation
3. **Pre-flight enforcement** — running checks before risky operations
4. **Gradual automation** — eventually these checks become reflexive

The goal: mistakes teach you once, checks prevent repeats.
