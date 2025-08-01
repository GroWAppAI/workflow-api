#!/bin/bash

# CI/CD Pipeline Monitoring Script
# Uses GitHub CLI to monitor workflow runs

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

print_status() {
    local status=$1
    local message=$2
    if [ "$status" = "SUCCESS" ]; then
        echo -e "${GREEN}✅ $message${NC}"
    elif [ "$status" = "FAILURE" ]; then
        echo -e "${RED}❌ $message${NC}"
    elif [ "$status" = "PENDING" ]; then
        echo -e "${YELLOW}⏳ $message${NC}"
    else
        echo -e "${BLUE}ℹ️  $message${NC}"
    fi
}

echo "🔍 Monitoring CI/CD Pipeline..."
echo "================================"

# Check if gh is authenticated
if ! gh auth status >/dev/null 2>&1; then
    echo "❌ GitHub CLI not authenticated. Please run: gh auth login"
    exit 1
fi

# Get the latest workflow run
echo "📊 Getting latest workflow run..."
LATEST_RUN=$(gh run list --limit 1 --json id,status,conclusion,workflowName,createdAt,url --jq '.[0]')

if [ "$LATEST_RUN" = "null" ]; then
    echo "❌ No workflow runs found"
    exit 1
fi

# Extract run details
RUN_ID=$(echo "$LATEST_RUN" | jq -r '.id')
STATUS=$(echo "$LATEST_RUN" | jq -r '.status')
CONCLUSION=$(echo "$LATEST_RUN" | jq -r '.conclusion')
WORKFLOW_NAME=$(echo "$LATEST_RUN" | jq -r '.workflowName')
CREATED_AT=$(echo "$LATEST_RUN" | jq -r '.createdAt')
URL=$(echo "$LATEST_RUN" | jq -r '.url')

echo "📋 Workflow Details:"
echo "   Name: $WORKFLOW_NAME"
echo "   ID: $RUN_ID"
echo "   Status: $STATUS"
echo "   Conclusion: $CONCLUSION"
echo "   Created: $CREATED_AT"
echo "   URL: $URL"

# Monitor the run
echo ""
echo "🔄 Monitoring run status..."

while true; do
    CURRENT_STATUS=$(gh run view $RUN_ID --json status,conclusion --jq '.status')
    CURRENT_CONCLUSION=$(gh run view $RUN_ID --json status,conclusion --jq '.conclusion')
    
    if [ "$CURRENT_STATUS" = "completed" ]; then
        if [ "$CURRENT_CONCLUSION" = "success" ]; then
            print_status "SUCCESS" "Pipeline completed successfully! 🎉"
            echo ""
            echo "📊 Final Results:"
            gh run view $RUN_ID --json jobs --jq '.jobs[] | "\(.name): \(.conclusion)"'
        else
            print_status "FAILURE" "Pipeline failed! ❌"
            echo ""
            echo "🔍 Failed Jobs:"
            gh run view $RUN_ID --json jobs --jq '.jobs[] | select(.conclusion == "failure") | "\(.name): \(.conclusion)"'
            echo ""
            echo "📋 Full logs: $URL"
        fi
        break
    elif [ "$CURRENT_STATUS" = "in_progress" ]; then
        print_status "PENDING" "Pipeline is running... ⏳"
        echo "   Jobs:"
        gh run view $RUN_ID --json jobs --jq '.jobs[] | "   \(.name): \(.conclusion // "running")"' 2>/dev/null || echo "   Loading jobs..."
    else
        print_status "PENDING" "Pipeline is queued... ⏳"
    fi
    
    sleep 10
done

echo ""
echo "💡 Quick Actions:"
echo "  • View full logs: $URL"
echo "  • Run locally: ./scripts/ci-simulation.sh"
echo "  • Check status: gh run list --limit 5" 