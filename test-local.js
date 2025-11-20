/**
 * LOCAL TEST RUNNER
 * 
 * Tests pure functions locally without needing Google Apps Script APIs.
 * Run with: node test-local.js
 * 
 * Note: Only functions without GAS dependencies can be tested here.
 */

// Mock Google Apps Script Logger
global.Logger = {
  log: (...args) => console.log(...args)
};

// Import functions to test (copy pure functions here)
function formatCurrency_(value) {
  return '$ ' + value.toLocaleString('en-US', { maximumFractionDigits: 0 });
}

function formatDate_(date = new Date(), format = 'yyyy-MM-dd') {
  // Simplified version for local testing
  const d = date || new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  
  if (format === 'yyyy-MM-dd') {
    return `${year}-${month}-${day}`;
  } else if (format === 'yyyyMMdd') {
    return `${year}${month}${day}`;
  } else if (format === 'yyyyMMdd-HHmmss') {
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    const seconds = String(d.getSeconds()).padStart(2, '0');
    return `${year}${month}${day}-${hours}${minutes}${seconds}`;
  }
  return `${year}-${month}-${day}`;
}

function formatTimestamp_() {
  return formatDate_(new Date(), 'yyyyMMdd-HHmmss');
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

  return {
    lineItems,
    totals: {
      totalCost,
      totalSales,
      totalWeight
    }
  };
}

// Test functions
function testFormatCurrency() {
  const assert = require('assert');
  
  assert.strictEqual(formatCurrency_(1000), '$ 1,000', 'Should format 1000 correctly');
  assert.strictEqual(formatCurrency_(1234567), '$ 1,234,567', 'Should format large numbers');
  assert.strictEqual(formatCurrency_(0), '$ 0', 'Should format zero');
  assert.strictEqual(formatCurrency_(5), '$ 5', 'Should format single digit');
  assert.strictEqual(formatCurrency_(1234.56), '$ 1,235', 'Should round decimals');
  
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
  assert.strictEqual(result.lineItems[0].type, 'A', 'First item should be type A');
  assert.strictEqual(result.lineItems[0].qty, 2, 'First item should have qty 2');
  assert.strictEqual(result.lineItems[0].subCost, 200, 'First item subCost should be 200');
  assert.strictEqual(result.totals.totalCost, 530, 'Total cost should be 530');
  assert.strictEqual(result.totals.totalSales, 664, 'Total sales should be 664');
  assert.strictEqual(result.totals.totalWeight, 138000, 'Total weight should be 138000');
  
  console.log('✅ computeTotals tests passed');
}

function testFormatDate() {
  const assert = require('assert');
  
  // Test with default format
  const result1 = formatDate_();
  assert.match(result1, /^\d{4}-\d{2}-\d{2}$/, 'Should match yyyy-MM-dd format');
  
  // Test with custom format
  const testDate = new Date('2025-01-20T12:00:00Z');
  const result2 = formatDate_(testDate, 'yyyyMMdd');
  assert.strictEqual(result2, '20250120', 'Should format as yyyyMMdd');
  
  console.log('✅ formatDate tests passed');
}

function testFormatTimestamp() {
  const assert = require('assert');
  
  const result = formatTimestamp_();
  assert.match(result, /^\d{8}-\d{6}$/, 'Should match yyyyMMdd-HHmmss format');
  
  console.log('✅ formatTimestamp tests passed');
}

// Run all tests
console.log('🧪 Running local unit tests...\n');

try {
  testFormatCurrency();
  testComputeTotals();
  testFormatDate();
  testFormatTimestamp();
  
  console.log('\n✅ All local tests passed!');
  process.exit(0);
} catch (error) {
  console.error('\n❌ Test failed:', error.message);
  console.error(error.stack);
  process.exit(1);
}

