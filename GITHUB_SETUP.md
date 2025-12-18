# GitHub Integration Guide

This guide will help you integrate this project with your GitHub profile.

## Quick Start

### Step 1: Install Git

If Git is not installed on your Windows machine:

**Option A: Using winget (recommended)**
```powershell
winget install Git.Git
```

**Option B: Download installer**
- Visit: https://git-scm.com/download/win
- Download and run the installer
- Restart your terminal after installation

### Step 2: Create GitHub Personal Access Token

1. Go to GitHub Settings: https://github.com/settings/tokens
2. Click **"Generate new token (classic)"**
3. Give it a descriptive name (e.g., "PRO_SOW_GPT Integration")
4. Select scopes:
   - ✅ `repo` (Full control of private repositories)
   - ✅ `workflow` (if you plan to use GitHub Actions)
5. Click **"Generate token"**
6. **Copy the token immediately** (you won't be able to see it again!)

### Step 3: Run Setup Script

**Option A: Using Python Script (Recommended)**
```powershell
# Install Python dependencies
pip install -r requirements.txt

# Run setup script
python setup_github.py
```

**Option B: Using PowerShell Script**
```powershell
.\setup_github.ps1
```

**Option C: Manual Setup**
```powershell
# Initialize Git
git init

# Configure user
git config user.name "surajdeval"
git config user.email "your-email@example.com"

# Add remote (replace YOUR_TOKEN with your actual token)
git remote add origin https://YOUR_TOKEN@github.com/surajdeval/PRO_SOW_GPT.git

# Or without token (you'll be prompted for credentials)
git remote add origin https://github.com/surajdeval/PRO_SOW_GPT.git
```

### Step 4: Create Repository on GitHub

1. Go to: https://github.com/new
2. Repository name: `PRO_SOW_GPT`
3. Description: "PRO SOW GPT Workflow - Automated Statement of Work generation"
4. Choose Public or Private
5. **Do NOT** initialize with README (we already have files)
6. Click **"Create repository"**

### Step 5: Push Your Code

```powershell
# Stage all files
git add .

# Create initial commit
git commit -m "Initial commit: PRO SOW GPT workflow"

# Set main branch (if needed)
git branch -M main

# Push to GitHub
git push -u origin main
```

If you used a token in the remote URL, the push should work automatically.
Otherwise, you'll be prompted for credentials.

## Using Your Token

### Method 1: Environment Variable (Recommended)

**PowerShell:**
```powershell
$env:GITHUB_TOKEN = "your_token_here"
```

**CMD:**
```cmd
set GITHUB_TOKEN=your_token_here
```

### Method 2: Token File

Create a file named `.github_token` in the project root:
```
your_token_here
```

This file is already in `.gitignore`, so it won't be committed.

### Method 3: GitHub Integration Script

Run the helper script:
```powershell
python github_integration.py
```

This will:
- Verify your token
- Show your GitHub profile info
- Check if the repository exists
- Optionally create the repository

## Verify Integration

After setup, verify everything works:

```powershell
# Check remote configuration
git remote -v

# Check Git configuration
git config --list

# Test connection
git fetch origin
```

## Troubleshooting

### "Git is not recognized"
- Install Git (see Step 1)
- Restart your terminal
- Verify: `git --version`

### "Authentication failed"
- Verify your token is correct
- Check token permissions (must have `repo` scope)
- Try updating remote URL with token:
  ```powershell
  git remote set-url origin https://YOUR_TOKEN@github.com/surajdeval/PRO_SOW_GPT.git
  ```

### "Repository not found"
- Make sure you created the repository on GitHub first
- Verify the repository name matches: `PRO_SOW_GPT`
- Check your GitHub username: `surajdeval`

### "Permission denied"
- Your token might have expired
- Generate a new token with proper permissions
- Update the remote URL with the new token

## Security Notes

⚠️ **Important Security Tips:**

1. **Never commit your token** to the repository
2. The `.gitignore` file excludes token files
3. Use environment variables for tokens in production
4. Rotate your tokens regularly
5. Use fine-grained tokens with minimal permissions when possible

## Next Steps

After successful integration:

1. ✅ Your code is now on GitHub
2. ✅ You can collaborate with others
3. ✅ Set up GitHub Actions for CI/CD (optional)
4. ✅ Enable GitHub Pages for documentation (optional)
5. ✅ Add collaborators if needed

## Need Help?

- GitHub Docs: https://docs.github.com
- Git Documentation: https://git-scm.com/doc
- Your Repository: https://github.com/surajdeval/PRO_SOW_GPT

