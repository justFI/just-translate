#!/bin/bash

# VSCode JustTranslate Plugin - GitHub Setup Script

echo "🚀 VSCode JustTranslate Plugin - GitHub Setup"
echo "=============================================="
echo ""

# Check if git is initialized
if [ ! -d ".git" ]; then
  echo "❌ Git repository not initialized. Run 'git init' first."
  exit 1
fi

# Get repository name
REPO_NAME="justtranslate"
GITHUB_USER="yangyaohui"
REPO_URL="https://github.com/${GITHUB_USER}/${REPO_NAME}.git"

echo "📋 Repository Information:"
echo "   Name: ${REPO_NAME}"
echo "   URL:  ${REPO_URL}"
echo ""

# Check if remote already exists
if git remote get-url origin &> /dev/null; then
  echo "⚠️  Remote 'origin' already exists."
  echo "   Current remote: $(git remote get-url origin)"
  echo ""
  read -p "Do you want to update it? (y/n): " -n 1 -r
  echo
  if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "❌ Aborted."
    exit 1
  fi
else
  echo "🔗 Adding remote 'origin'..."
  git remote add origin "${REPO_URL}"
  echo "✅ Remote added!"
fi

echo ""
echo "📝 Next Steps:"
echo "============="
echo ""
echo "1️⃣  Create repository on GitHub:"
echo "   🌐 Go to: https://github.com/new"
echo "   📋 Repository name: ${REPO_NAME}"
echo "   📖 Description: A powerful VSCode IDE translation plugin with multi-engine support"
echo "   🔒 Public or Private: Public"
echo "   ✅ Don't initialize with README (we already have one)"
echo ""
echo "2️⃣  Push to GitHub:"
echo "   bash git push -u origin main"
echo ""
echo "3️⃣  Add VSCode extension badge to README:"
echo "   🌐 https://marketplace.visualstudio.com/vscode/publishers/${GITHUB_USER}"
echo ""
echo "📦 Quick Commands:"
echo "================="
echo "git branch -M main"
echo "git push -u origin main"
echo ""

# Check if user wants to push now
read -p "🤔 Have you created the GitHub repository? (y/n): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
  echo "🚀 Pushing to GitHub..."
  echo ""
  
  # Rename branch to main if needed
  git branch -M main 2>/dev/null || true
  
  # Push
  if git push -u origin main; then
    echo ""
    echo "✅ Success! Your plugin is now on GitHub!"
    echo ""
    echo "🔗 View your repository:"
    echo "   ${REPO_URL}"
    echo ""
    echo "📊 Next steps:"
    echo "   1. Create a release tag"
    echo "   2. Publish to VSCode Marketplace"
    echo "   3. Share with the community! 🎉"
  else
    echo ""
    echo "❌ Push failed. Please check:"
    echo "   - Repository exists on GitHub"
    echo "   - You have push permissions"
    echo "   - Remote URL is correct"
  fi
else
  echo ""
  echo "📌 Remember to run these commands after creating the repository:"
  echo "   git branch -M main"
  echo "   git push -u origin main"
fi
