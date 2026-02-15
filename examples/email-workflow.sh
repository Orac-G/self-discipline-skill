#!/bin/bash
# Example: Complete email workflow with discipline tracking

set -e

SKILL_DIR="$(dirname "$(dirname "$0")")"

echo "=== Email Workflow with Self-Discipline ==="
echo ""

# Step 1: Session initialization
echo "Step 1: Initialize session"
node "$SKILL_DIR/session-init.js"
echo ""

# Step 2: Run pre-flight check
echo "Step 2: Run email pre-flight check"
RECIPIENT="john.t.whelan@gmail.com"
node "$SKILL_DIR/common-sense-checks.js" email "$RECIPIENT"
echo ""

# Step 3: Record check was run
echo "Step 3: Record discipline - check ran"
node "$SKILL_DIR/discipline-tracker.js" check_ran email
echo ""

# Step 4: Send the email (example only - replace with your send command)
echo "Step 4: Send email"
echo "  [In real usage: node send-email.js $RECIPIENT 'Subject' 'Body']"
echo "  Simulating successful send..."
echo ""

# Step 5: Record discipline success
echo "Step 5: Record discipline - operation completed"
node "$SKILL_DIR/discipline-tracker.js" operation_done email "sent to $RECIPIENT"
echo ""

# Step 6: Show stats
echo "Step 6: View discipline statistics"
node "$SKILL_DIR/discipline-tracker.js" stats
echo ""

echo "=== Workflow Complete ==="
echo ""
echo "✓ Check was run before operation"
echo "✓ Discipline was maintained"
echo "✓ Progress tracked toward automatic habit"
