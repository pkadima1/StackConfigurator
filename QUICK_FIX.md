# Quick Fix: Remove test-local.js from Apps Script

## The Problem
`test-local.js` was accidentally pushed to Apps Script, causing the error:
```
ReferenceError: global is not defined
```

## The Solution

### Option 1: Remove via Apps Script Editor (Easiest)
1. Open your Apps Script project: https://script.google.com
2. In the left sidebar, find `test-local.js` or any `.js` files
3. Click the **3-dot menu** next to the file
4. Select **Delete**
5. Save your project

### Option 2: Remove via clasp pull/push
1. Check what files are in Apps Script:
   ```bash
   clasp pull
   ```
2. If `test-local.js` is pulled, delete it locally:
   ```bash
   rm test-local.js
   ```
   (Just kidding - keep it for local testing!)
3. Actually, just delete it from Apps Script manually (Option 1 is easier)

## Prevention
The `.claspignore` file has been updated to exclude:
- `test-local.js` (Node.js test file)
- `*.local.js` (any local test files)

Now when you run `clasp push`, these files won't be uploaded.

## Remember
- ✅ `test-local.js` → Run locally with `node test-local.js` (Node.js)
- ✅ `Tests.gs` → Run in Apps Script with `clasp run runAllTests`
- ❌ Don't push `.js` files to Apps Script (unless they're specifically for Apps Script)

