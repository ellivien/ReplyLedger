#!/bin/zsh
set -euo pipefail

SCRIPT_DIR="${0:A:h}"
REPOSITORY_NAME="ReplyLedger"
DESCRIPTION="A private, local-first macOS reply-template copier with optional Apple Numbers logging. Copy, send and record recurring replies without handing your inbox to a CRM."

cd "$SCRIPT_DIR"

if ! command -v gh >/dev/null 2>&1; then
  echo "GitHub CLI is not installed. Install it from https://cli.github.com and run this file again."
  read -r "?Press Return to close."
  exit 1
fi

if ! gh auth status -h github.com >/dev/null 2>&1; then
  echo "ReplyLedger needs you to sign in to GitHub."
  echo "GitHub will open its own secure browser login. No token is stored in this project."
  gh auth login -h github.com -p https -w
fi

GITHUB_OWNER="$(gh api user --jq .login)"
REPOSITORY="$GITHUB_OWNER/$REPOSITORY_NAME"
REMOTE_URL="https://github.com/$REPOSITORY.git"

if gh repo view "$REPOSITORY" >/dev/null 2>&1; then
  echo "The repository $REPOSITORY already exists. It will be updated rather than recreated."
  if git remote get-url origin >/dev/null 2>&1; then
    git remote set-url origin "$REMOTE_URL"
  else
    git remote add origin "$REMOTE_URL"
  fi
else
  gh repo create "$REPOSITORY" \
    --public \
    --source=. \
    --remote=origin \
    --description "$DESCRIPTION"
fi

git push -u origin main

gh repo edit "$REPOSITORY" \
  --description "$DESCRIPTION" \
  --add-topic macos \
  --add-topic macos-app \
  --add-topic automation \
  --add-topic workflow-automation \
  --add-topic jxa \
  --add-topic javascript-for-automation \
  --add-topic apple-numbers \
  --add-topic clipboard-manager \
  --add-topic reply-templates \
  --add-topic email-templates \
  --add-topic message-templates \
  --add-topic template-manager \
  --add-topic local-first \
  --add-topic privacy-first \
  --add-topic offline-first \
  --add-topic personal-crm \
  --add-topic productivity-tool \
  --add-topic community-management \
  --add-topic small-business-tools \
  --add-topic open-source

echo
echo "ReplyLedger is public: https://github.com/$REPOSITORY"
echo
read -r "?Press Return to close."
