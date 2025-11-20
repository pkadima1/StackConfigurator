/*****************************************************************************
 * DATAPARSER.GS - Data Reading and Processing
 * 
 * Purpose: Handles reading data from Google Sheets and processing it into
 * usable formats. Includes config reading, module quantity parsing, and
 * total calculations.
 *****************************************************************************/

/**********************
 * CONFIG READING
 **********************/

/**
 * Reads module configuration data from the Config sheet into a simple map.
 * @param {GoogleAppsScript.Spreadsheet.Spreadsheet} ss The active spreadsheet.
 * @returns {Object} A map of module configurations: {A: {label, cost, sales, weight}, ...}.
 */
function getModuleConfigMap_(ss) {
  const sheet = ss.getSheetByName(CONFIG_SHEET);
  if (!sheet) {
    throw new Error(`Config sheet not found: ${CONFIG_SHEET}`);
  }

  const data = sheet.getDataRange().getValues();
  if (data.length < 2) {
    throw new Error('Config sheet has no data.');
  }

  const header = data[0];
  const rows = data.slice(1);

  const map = {};
  const idxType = header.indexOf('ModuleType');
  const idxLabel = header.indexOf('Label');
  const idxCost = header.indexOf('CostPerUnit');
  const idxSales = header.indexOf('SalesPerUnit');
  const idxWeight = header.indexOf('WeightPerUnit');

  if (idxType === -1) throw new Error('Config sheet missing "ModuleType" column.');

  rows.forEach(r => {
    const type = r[idxType];
    if (!type) return;
    map[type] = {
      label: String(r[idxLabel] || type),
      cost: Number(r[idxCost] || 0),
      sales: Number(r[idxSales] || 0),
      weight: Number(r[idxWeight] || 0),
    };
  });

  return map;
}

/**********************
 * MODULE QUANTITY PARSING
 **********************/

/**
 * Parses module quantities from the Input sheet.
 * @param {GoogleAppsScript.Spreadsheet.Sheet} inputSheet The Input sheet.
 * @returns {Object} Object with buildingName (string) and modules (array of {type, qty}).
 */
function parseModuleQuantities_(inputSheet) {
  const buildingName = inputSheet.getRange(INPUT_BUILDING_NAME_CELL).getValue() || 'Untitled Modular Building';
  const qtyRange = inputSheet.getRange(`${INPUT_QUANTITY_COLUMNS[0]}${INPUT_QUANTITY_ROW}:${INPUT_QUANTITY_COLUMNS[INPUT_QUANTITY_COLUMNS.length - 1]}${INPUT_QUANTITY_ROW}`);
  const qtyRow = qtyRange.getValues()[0];

  const modules = [];
  qtyRow.forEach((qty, i) => {
    const parsedQty = Number(qty) || 0;
    // Per exercise constraint: Max 100 per single module type
    if (parsedQty > 0 && parsedQty <= MAX_MODULE_QUANTITY) {
      modules.push({ type: MODULE_TYPES[i], qty: parsedQty });
    } else if (parsedQty > MAX_MODULE_QUANTITY) {
      throw new Error(`Module ${MODULE_TYPES[i]} quantity exceeds the maximum of ${MAX_MODULE_QUANTITY}.`);
    }
  });

  return { buildingName, modules };
}

/**********************
 * TOTAL CALCULATIONS
 **********************/

/**
 * Computes the total cost, sales price, and weight for the building.
 * @param {Array<Object>} modules Array of modules with type and quantity.
 * @param {Object} configMap Configuration map for module specs.
 * @returns {Object} Object containing lineItems array and totals object.
 */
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

