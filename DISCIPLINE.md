# Self-Discipline System

## The Problem

Having common sense checks is useless if they don't actually get run. Self-discipline is the enforcement layer that ensures you follow the systems you've built.

## How It Works

**The Meta-Habit:** "Run the check before the risky operation"

This is tracked like any other habit — through repetition and success/failure recording.

## Workflow

**Before a risky operation:**

```bash
# 1. Run the common sense check
node common-sense-checks.js email john.t.whelan@gmail.com

# 2. Record that you ran it
node discipline-tracker.js check_ran email

# 3. Perform the operation
node send-email.js john.t.whelan@gmail.com "Subject" "Body"

# 4. Record discipline success
node discipline-tracker.js operation_done email "sent to john.t.whelan@gmail.com"
```

**What gets tracked:**

- Did you run the check within 5 minutes before the operation?
- If yes → discipline success (consecutive counter increases)
- If no → discipline failure (streak resets, failure recorded)

**Automatic threshold:**

- After 20 consecutive successes, the discipline becomes automatic
- Example: "check before email" is now a reflexive pattern

## Why This Works

**Visibility:** Skipping a check is no longer invisible — it gets logged as a failure

**Accountability:** Clear record of when you followed discipline vs when you didn't

**Habit formation:** Through repetition, "check before act" becomes automatic

**Feedback loop:** Stats show progress toward making discipline reflexive

## Integration with Other Systems

**SESSION.md** tells you which checks are relevant for current work

**common-sense-checks.js** provides the actual validation

**discipline-tracker.js** ensures you actually run them

Together: Memory (what to do) → Common Sense (how to check) → Discipline (actually checking)

## Commands

```bash
# Record that a check was run
node discipline-tracker.js check_ran email

# Verify check ran before operation, record success/failure
node discipline-tracker.js operation_done email "details"

# View statistics
node discipline-tracker.js stats

# Reset tracker for a type
node discipline-tracker.js reset email
```

## Tracked Operations

- **email**: Sending emails (recipient verification)
- **api_write**: External API writes (rate limits, duplicates)
- **claim_done**: Claiming completion (verification required)
- **external_comms**: Communicating with humans/agents (privacy, tone)

## Success Metrics

- **Consecutive successes**: Current streak of check-before-act
- **Total successes**: All-time successful discipline instances
- **Total failures**: Times you skipped the check
- **Success rate**: Percentage of times you followed discipline

## What Failure Looks Like

```
✗ DISCIPLINE FAILURE: email
  Reason: No check found before operation
  Lost streak: 5
  Total failures: 1

  ⚠️  Skipped the check before acting — broke discipline pattern
```

This means: You sent an email without running the email check first.

## What Success Looks Like

```
✓ Discipline SUCCESS: email
  Consecutive: 8
  sent to john.t.whelan@gmail.com
```

After 20 consecutive: "email discipline is now automatic"

## Design Philosophy

**Not punitive** — failures just reset the streak, don't block operations

**Transparency** — makes skipping visible instead of invisible

**Gradual improvement** — builds the pattern through repetition

**Realistic** — doesn't require infrastructure changes, just logging discipline

## Keeping It Simple

This system intentionally does NOT:
- Block operations (you can still skip checks)
- Require code modifications to tools
- Add complexity to simple tasks
- Generate false positives

It ONLY:
- Tracks whether you ran the check
- Records success/failure
- Shows progress toward automatic discipline

The goal: Make "check before act" as reflexive as "read the file before editing it."
