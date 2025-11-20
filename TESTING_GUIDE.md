# Local Testing Guide for Google Apps Script

## Overview

Google Apps Script runs in Google's cloud environment, so **full local testing isn't possible** because the GAS APIs (SpreadsheetApp, DocumentApp, DriveApp, etc.) require Google's servers. However, you can use **clasp** to test functions remotely and set up a testing workflow.

---

## Option 1: Test Functions Remotely with clasp (Recommended)

Use `clasp run` to execute functions in your Apps Script project remotely from your local machine.

### Setup

1. **Install clasp** (if not already installed):
```bash
npm install -g @google/clasp
```

2. **Login to Google**:
```bash
clasp login
```

3. **Pull current code** (optional):
```bash
clasp pull
```

### Create Test Functions

Create a test file in your project:

```javascript
// Tests.gs
/**
 * Test runner - runs all tests
 */
function runAllTests() {
  const tests = [
    testFormatCurrency,
    testComputeTotals,
    testParseModuleQuantities,
    // Add more test functions here
  ];
  
  let passed = 0;
  let failed = 0;
  const results = [];
  
  tests.forEach(test => {
    try {
      test();
      passed++;
      results.push(`✅ ${test.name}: PASSED`);
      Logger.log(`✅ ${test.name}: PASSED`);
    } catch (e) {
      failed++;
      results.push(`❌ ${test.name}: FAILED - ${e.message}`);
      Logger.log(`❌ ${test.name}: FAILED - ${e.message}`);
      Logger.log(e.stack);
    }
  });
  
  Logger.log('\n=== TEST RESULTS ===');
  Logger.log(`Passed: ${passed}, Failed: ${failed}`);
  results.forEach(r => Logger.log(r));
  
  // Return results for clasp run
  return {
    passed,
    failed,
    total: tests.length,
    results
  };
}

/**
 * Test formatCurrency function
 */
function testFormatCurrency() {
  const result1 = formatCurrency_(1000);
  if (result1 !== '$ 1,000') {
    throw new Error(`Expected '$ 1,000', got '${result1}'`);
  }
  
  const result2 = formatCurrency_(1234567);
  if (result2 !== '$ 1,234,567') {
    throw new Error(`Expected '$ 1,234,567', got '${result2}'`);
  }
  
  Logger.log('✅ formatCurrency tests passed');
}

/**
 * Test computeTotals function
 */
function testComputeTotals() {
  const modules = [
    { type: 'A', qty: 2 },
    { type: 'B', qty: 3 }
  ];
  
  const configMap = {
    A: { label: 'Module A', cost: 100, sales: 125, weight: 24000 },
    B: { label: 'Module B', cost: 110, sales: 138, weight: 30000 }
  };
  
  const result = computeTotals_(modules, configMap);
  
  // Check lineItems
  if (result.lineItems.length !== 2) {
    throw new Error(`Expected 2 line items, got ${result.lineItems.length}`);
  }
  
  // Check totals
  const expectedCost = (2 * 100) + (3 * 110); // 200 + 330 = 530
  if (result.totals.totalCost !== expectedCost) {
    throw new Error(`Expected totalCost ${expectedCost}, got ${result.totals.totalCost}`);
  }
  
  Logger.log('✅ computeTotals tests passed');
}

/**
 * Test parseModuleQuantities function (requires mock or test spreadsheet)
 * Note: This requires SpreadsheetApp, so it needs to run in Apps Script
 */
function testParseModuleQuantities() {
  // This test requires a test spreadsheet
  // Create a test spreadsheet and pass its ID
  const testSpreadsheetId = 'YOUR_TEST_SPREADSHEET_ID';
  const ss = SpreadsheetApp.openById(testSpreadsheetId);
  const inputSheet = ss.getSheetByName(INPUT_SHEET);
  
  // Set test data
  inputSheet.getRange(INPUT_BUILDING_NAME_CELL).setValue('Test Building');
  inputSheet.getRange(`${INPUT_QUANTITY_COLUMNS[0]}${INPUT_QUANTITY_ROW}:${INPUT_QUANTITY_COLUMNS[4]}${INPUT_QUANTITY_ROW}`)
    .setValues([[2, 3, 4, 3, 1]]);
  
  // Run test
  const result = parseModuleQuantities_(inputSheet);
  
  if (result.buildingName !== 'Test Building') {
    throw new Error(`Expected 'Test Building', got '${result.buildingName}'`);
  }
  
  if (result.modules.length !== 5) {
    throw new Error(`Expected 5 modules, got ${result.modules.length}`);
  }
  
  Logger.log('✅ parseModuleQuantities tests passed');
}
```

### Run Tests Locally

```bash
# Run the test function remotely
clasp run runAllTests

# Or run a specific test
clasp run testFormatCurrency

# Run with function parameters (if needed)
clasp run generateBuildingPdf
```

---

## Option 2: Create a Test/Staging Project

Set up a separate Apps Script project for testing to avoid affecting production.

### Setup Test Project

1. **Create a new Apps Script project** (in Google Drive or script.google.com)

2. **Get the script ID** from the test project

3. **Create `.clasp.test.json`**:
```json
{
  "scriptId": "YOUR_TEST_PROJECT_SCRIPT_ID",
  "rootDir": ".",
  "scriptExtensions": [".js", ".gs"],
  "filePushOrder": []
}
```

4. **Push to test project**:
```bash
clasp push --projectId YOUR_TEST_PROJECT_SCRIPT_ID
```

5. **Or use a different clasp config**:
```bash
# Switch to test config
cp .clasp.json .clasp.prod.json
cp .clasp.test.json .clasp.json

# Push to test
clasp push

# Switch back to production
cp .clasp.prod.json .clasp.json
```

---

## Option 3: Unit Test Pure Functions Locally

Test pure functions (functions without GAS dependencies) locally using Node.js.

### Setup

1. **Create `package.json`**:
```json
{
  "name": "stack-configurator-tests",
  "version": "1.0.0",
  "scripts": {
    "test": "node test-runner.js"
  },
  "devDependencies": {
    "assert": "^2.0.0"
  }
}
```

2. **Create `test-runner.js`**:
```javascript
// test-runner.js
// Mock Google Apps Script Logger
global.Logger = {
  log: (...args) => console.log(...args)
};

// Copy pure functions from Utils.gs, DataParser.gs (computed parts)
// These functions don't use SpreadsheetApp, DocumentApp, etc.

function formatCurrency_(value) {
  return '$ ' + value.toLocaleString('en-US', { maximumFractionDigits: 0 });
}

function computeTotals_(modules, configMap) {
  const lineItems = [];
  let totalCost = 0;
  let totalSales = 0;
  let totalWeight = 0;

  modules.forEach(m => {
    const cfg = configMap[m.type];
    if (!cfg) return;

    const qty = m.qty;
    const subCost = qty * cfg.cost;
    const subSales = qty * cfg.sales;
    const subWeight = qty * cfg.weight;

    totalCost += subCost;
    totalSales += subSales;
    totalWeight += subWeight;

    lineItems.push({
      type: m.type,
      label: cfg.label,
      qty,
      unitCost: cfg.cost,
      unitSales: cfg.sales,
      unitWeight: cfg.weight,
      subCost,
      subSales,
      subWeight
    });
  });

  return { lineItems, totals: { totalCost, totalSales, totalWeight } };
}

// Tests
function testFormatCurrency() {
  const assert = require('assert');
  
  assert.strictEqual(formatCurrency_(1000), '$ 1,000', 'Should format 1000 correctly');
  assert.strictEqual(formatCurrency_(1234567), '$ 1,234,567', 'Should format large numbers');
  assert.strictEqual(formatCurrency_(0), '$ 0', 'Should format zero');
  
  console.log('✅ formatCurrency tests passed');
}

function testComputeTotals() {
  const assert = require('assert');
  
  const modules = [
    { type: 'A', qty: 2 },
    { type: 'B', qty: 3 }
  ];
  
  const configMap = {
    A: { label: 'Module A', cost: 100, sales: 125, weight: 24000 },
    B: { label: 'Module B', cost: 110, sales: 138, weight: 30000 }
  };
  
  const result = computeTotals_(modules, configMap);
  
  assert.strictEqual(result.lineItems.length, 2, 'Should have 2 line items');
  assert.strictEqual(result.totals.totalCost, 530, 'Total cost should be 530');
  assert.strictEqual(result.totals.totalSales, 664, 'Total sales should be 664');
  assert.strictEqual(result.totals.totalWeight, 138000, 'Total weight should be 138000');
  
  console.log('✅ computeTotals tests passed');
}

// Run all tests
testFormatCurrency();
testComputeTotals();
console.log('\n✅ All local tests passed!');
```

3. **Run tests**:
```bash
npm test
```

---

## Option 4: Use clasp logs for Debugging

Monitor execution logs from your local machine:

```bash
# Watch logs in real-time
clasp logs --watch

# View recent logs
clasp logs

# View logs for specific function
clasp logs --function generateBuildingPdf
```

---

## Recommended Workflow

### Development Workflow

1. **Write code locally** in your editor
2. **Test pure functions** locally (Option 3)
3. **Push to test project** using clasp (Option 2)
4. **Run integration tests** remotely with `clasp run` (Option 1)
5. **Check logs** with `clasp logs` if issues occur
6. **Push to production** when tests pass

### Quick Test Script

Create a `test.sh` script:

```bash
#!/bin/bash
# test.sh

echo "🧪 Running local unit tests..."
node test-runner.js

if [ $? -eq 0 ]; then
  echo ""
  echo "🚀 Pushing to test project..."
  clasp push --projectId YOUR_TEST_PROJECT_SCRIPT_ID
  
  echo ""
  echo "✅ Running remote integration tests..."
  clasp run runAllTests --projectId YOUR_TEST_PROJECT_SCRIPT_ID
  
  echo ""
  echo "📋 Checking logs..."
  clasp logs --projectId YOUR_TEST_PROJECT_SCRIPT_ID
else
  echo "❌ Local tests failed. Fix errors before pushing."
  exit 1
fi
```

Make it executable:
```bash
chmod +x test.sh
./test.sh
```

---

## Limitations

⚠️ **What CAN'T be tested locally:**
- SpreadsheetApp operations (reading/writing sheets)
- DocumentApp operations (creating/modifying docs)
- DriveApp operations (file operations)
- SlidesApp operations (presentation manipulation)
- Any Google API calls

✅ **What CAN be tested locally:**
- Pure calculation functions (`computeTotals_`, `formatCurrency_`)
- Data transformation logic
- String formatting functions
- Business logic without GAS dependencies

---

## Best Practices

1. **Separate concerns**: Keep pure functions separate from GAS-dependent functions
2. **Write test functions**: Create test functions in `Tests.gs`
3. **Use test project**: Always test in a separate project before production
4. **Monitor logs**: Use `clasp logs` to debug issues
5. **Version control**: Use git to track changes before pushing with clasp

---

## Resources

- [clasp Documentation](https://github.com/google/clasp)
- [Google Apps Script Testing Best Practices](https://developers.google.com/apps-script/guides/testing)
- [Apps Script Execution API](https://developers.google.com/apps-script/api/how-tos/execute)

