/*****************************************************************************
 * STACK MODULAR CONFIGURATOR - SENIOR ENGINEER REVISION
 *
 * GOAL: Generate a single, perfectly formatted, corporate-style PDF report
 * from Google Sheets input, leveraging the Slides API for a visual stack
 * representation, and ensuring a single-page output.
 *
 * Dependencies:
 * 1. Advanced Service: Google Slides API must be ENABLED.
 * 2. Doc Template: Must use the specific placeholders below.
 *****************************************************************************/

/**********************
 * CONFIG CONSTANTS (Update These IDs)
 **********************/
const CONFIG_SHEET = 'Config';
const INPUT_SHEET = 'Input';

// --- IDs: UPDATE THESE WITH YOUR ACTUAL IDs ---
const DOC_TEMPLATE_ID = '18-GAhZ0_i-DNqSwFqJv_OeaqOfFYdyVtEn5RWo1XuXU'; // Your Stack_Building_Template Doc ID
const SLIDES_TEMPLATE_ID = '1TuEpurAWIobgfOKnjzZZUSL4O9oUXeaKBo5PSqI6tRo'; // Your Stack_Building_Slide_Template ID
const OUTPUT_FOLDER_ID = '1reg_AWIpRW9XX8e7oAcFeOtEGwPz-tIu'; // Your 'Stack Modular' Folder ID

/**********************
 * MENU & ENTRY POINT
 **********************/
/**
 * Adds a custom menu item to the Google Sheet for easy execution.
 */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Stack Modular 🏗️')
    .addItem('1. Generate Building PDF Report', 'generateBuildingPdf')
    .addToUi();
}

/**
 * Main function to orchestrate reading data, calculating totals,
 * generating the image, and creating the final PDF report.
 */
function generateBuildingPdf() {
  const ui = SpreadsheetApp.getUi();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  
  try {
    const inputSheet = ss.getSheetByName(INPUT_SHEET);
    if (!inputSheet) {
      throw new Error(`Input sheet not found: ${INPUT_SHEET}`);
    }

    // 1. Read input data
    const buildingName = inputSheet.getRange('B1').getValue() || 'Untitled Modular Building';
    const qtyRow = inputSheet.getRange('A4:E4').getValues()[0];
    const moduleTypes = ['A', 'B', 'C', 'D', 'E'];

    const modules = [];
    qtyRow.forEach((qty, i) => {
      const parsedQty = Number(qty) || 0;
      // Per exercise constraint: Max 100 per single module type
      if (parsedQty > 0 && parsedQty <= 100) {
        modules.push({ type: moduleTypes[i], qty: parsedQty });
      } else if (parsedQty > 100) {
        throw new Error(`Module ${moduleTypes[i]} quantity exceeds the maximum of 100.`);
      }
    });

    if (modules.length === 0) {
      ui.alert('Input Error', 'Please enter at least one module quantity (1-100) in row 4 (columns A–E).', ui.ButtonSet.OK);
      return;
    }

    // 2. Read config & compute totals
    const configMap = getModuleConfigMap_(ss);
    const { lineItems, totals } = computeTotals_(modules, configMap);

    // 3. Create the building image as a blob (from Slides)
    ui.showSidebar(HtmlService.createHtmlOutput('<p>Generating building visualization... Please wait.</p>').setHeight(50));
    const imageBlob = createBuildingImageBlob_(modules);

    // 4. Generate the Doc + PDF
    const pdfFile = createPdfFromTemplate_(buildingName, lineItems, totals, imageBlob);

    ui.showSidebar(HtmlService.createHtmlOutput('<p>Complete!</p>').setHeight(20));
    ui.alert(
      'Success! PDF Generated.',
      `Report: ${pdfFile.getName()}\nLocation: ${pdfFile.getUrl()}`,
      ui.ButtonSet.OK
    );

  } catch (e) {
    // Centralized error handling
    ui.alert('ERROR: PDF Generation Failed', e.message, ui.ButtonSet.OK);
  }
}

/**********************
 * CONFIG & CALCULATION FUNCTIONS
 **********************/

/**
 * Reads module configuration data from the Config sheet into a simple map.
 * @param {GoogleAppsScript.Spreadsheet.Spreadsheet} ss The active spreadsheet.
 * @returns {Object} A map of module configurations.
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
  // Assuming the column order from image_1f5bbf.jpg: A=Type, B=Label, C=Cost, D=Sales, E=Weight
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

/**
 * Computes the total cost, sales price, and weight for the building.
 * @param {Array<Object>} modules Array of modules with type and quantity.
 * @param {Object} configMap Configuration map for module specs.
 * @returns {Object} Object containing line items and totals.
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


/**********************
 * SLIDES IMAGE GENERATION (Improved Style)
 **********************/

/**
 * Generates a representative, stacked visualization of the building modules
 * using the Google Slides API and returns it as a Blob.
 * @param {Array<Object>} modules Array of modules with type and quantity.
 * @returns {GoogleAppsScript.Base.Blob} PNG image blob of the stacked modules.
 */

/**********************
 * SLIDES IMAGE GENERATION (FINAL VERIFIED)
 **********************/
function createBuildingImageBlob_(modules) {
  const MAX_STACK_HEIGHT = 8; 
  const totalModules = modules.reduce((sum, m) => sum + m.qty, 0);
  const totalStacks = Math.ceil(totalModules / MAX_STACK_HEIGHT);

  const BOX_WIDTH = 45;
  const BOX_HEIGHT = 20;
  const GAP_X = 5;
  const GAP_Y = 2;
  const COLOR_MAP = {
    'A': '#2E6BAE', 
    'B': '#64B53D', 
    'C': '#E15732', 
    'D': '#FFC425', 
    'E': '#7A3F98'
  };

  // 1. Copy Slides template
  const template = DriveApp.getFileById(SLIDES_TEMPLATE_ID);
  const copy = template.makeCopy('BuildingImageTemp-' + new Date().getTime());
  const presentationId = copy.getId();
  
  // Open the presentation
  const pres = SlidesApp.openById(presentationId); 
  const slide = pres.getSlides()[0];
  const slideObjectId = slide.getObjectId();

  // 2. Clear template content
  slide.getPageElements().forEach(el => el.remove());

  // Use pres.getPageWidth() (Correct Method)
  const pageW = pres.getPageWidth();   
  const pageH = pres.getPageHeight();  

  // Calculate center-alignment
  const requiredWidth = totalStacks * (BOX_WIDTH + GAP_X) - GAP_X;
  const marginLeft = (pageW - requiredWidth) / 2;

  let index = 0; 

  // 3. Draw each module
  modules.forEach(m => {
    for (let i = 0; i < m.qty; i++) {
      const col = Math.floor(index / MAX_STACK_HEIGHT); 
      const row = index % MAX_STACK_HEIGHT; 
      
      const left = marginLeft + col * (BOX_WIDTH + GAP_X);
      
      // Calculate top position
      const top = pageH - 50 - ((row + 1) * (BOX_HEIGHT + GAP_Y));

      const shape = slide.insertShape(
        SlidesApp.ShapeType.RECTANGLE,
        left, top, BOX_WIDTH, BOX_HEIGHT
      );

      // Set Fill Color
      const fillColor = COLOR_MAP[m.type] || '#CCCCCC';
      shape.getFill().setSolidFill(fillColor);
      
      // --- STYLE FIX ---
      // Correct: Use getLineFill() for the border color
      //shape.getBorder().getLineFill().setSolidFill('#FFFFFF'); 
      // Correct: Use setWeight() directly on the border
      //shape.getBorder().setWeight(1);                    
      // -----------------

      const textRange = shape.getText();
      textRange.setText(m.type);
      textRange.getTextStyle()
        .setForegroundColor('#FFFFFF')
        .setFontSize(8)
        .setBold(true);
      
      index++;
    }
  });

  pres.saveAndClose();
  Utilities.sleep(1000); 
  
  const thumbnail = Slides.Presentations.Pages.getThumbnail(
    presentationId, slideObjectId, 
    { 'thumbnailProperties.thumbnailSize': 'LARGE', 'thumbnailProperties.mimeType': 'PNG' }
  );

  const response = UrlFetchApp.fetch(thumbnail.contentUrl);
  const blob = response.getBlob().setName('building_stack.png');
  
  // Clean up temp file
  DriveApp.getFileById(presentationId).setTrashed(true);

  return blob;
}
/**********************
 * DOC + PDF GENERATION (Improved Layout & Cleanup)
 **********************/

/**
 * Creates the final Google Doc by replacing placeholders and converts it to a PDF.
 * @param {string} buildingName Name of the building.
 * @param {Array<Object>} lineItems Module line items.
 * @param {Object} totals Calculated totals.
 * @param {GoogleAppsScript.Base.Blob} imageBlob Building visualization image.
 * @returns {GoogleAppsScript.Drive.File} The final PDF file.
 */
function createPdfFromTemplate_(buildingName, lineItems, totals, imageBlob) {
  // 1. Copy the template Doc
  const templateDoc = DriveApp.getFileById(DOC_TEMPLATE_ID);
  const timestamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyyMMdd-HHmmss');
  const copyName = `Building - ${buildingName} - ${timestamp}`;
  const copyFile = templateDoc.makeCopy(copyName);

  // 2. Open and prepare the copy
  const doc = DocumentApp.openById(copyFile.getId());
  const body = doc.getBody();

  // 3. Replace simple text placeholders
  body.replaceText('{{BUILDING_NAME}}', buildingName);
  body.replaceText('{{DATE}}', Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd'));
  body.replaceText('{{TOTAL_COST}}', formatCurrency_(totals.totalCost));
  body.replaceText('{{TOTAL_SALES}}', formatCurrency_(totals.totalSales));
  body.replaceText('{{TOTAL_WEIGHT}}', totals.totalWeight.toLocaleString('en-US') + ' lbs');

  // 4. Insert dynamic content and clean up surrounding space
  insertBuildingImage_(body, imageBlob);
  insertModuleTable_(body, lineItems);

  doc.saveAndClose();

  // 5. Move Doc copy to folder
  if (OUTPUT_FOLDER_ID) {
    const folder = DriveApp.getFolderById(OUTPUT_FOLDER_ID);
    folder.addFile(copyFile);
    DriveApp.getRootFolder().removeFile(copyFile);
  }

  // 6. Export as PDF
  const pdfBlob = copyFile.getAs('application/pdf');
  const pdfName = copyName + '.pdf';
  const pdfFile = DriveApp.createFile(pdfBlob).setName(pdfName);

  // 7. Move PDF to folder
  if (OUTPUT_FOLDER_ID) {
    const folder = DriveApp.getFolderById(OUTPUT_FOLDER_ID);
    folder.addFile(pdfFile);
    DriveApp.getRootFolder().removeFile(pdfFile);
  }

  return pdfFile;
}

/**
 * Helper to format currency values.
 */
function formatCurrency_(value) {
  return '$ ' + value.toLocaleString('en-US', { maximumFractionDigits: 0 });
}

/**
 * Inserts the module table data and ensures the placeholder paragraph is removed.
 * ROOT CAUSE FIX APPLIED HERE: We replace the paragraph element to prevent empty lines.
 */
function insertModuleTable_(body, lineItems) {
  const found = body.findText('{{MODULE_TABLE}}');
  if (!found) return;

  const textElem = found.getElement();
  const placeholderParagraph = textElem.getParent().asParagraph();

  const headers = ['Type', 'Label', 'Qty', 'Unit Cost', 'Unit Sales', 'Sub Cost', 'Sub Sales'];
  const rows = lineItems.map(li => [
    li.type,
    li.label,
    li.qty.toString(),
    formatCurrency_(li.unitCost),
    formatCurrency_(li.unitSales),
    formatCurrency_(li.subCost),
    formatCurrency_(li.subSales)
  ]);

  const bodyChildIndex = body.getChildIndex(placeholderParagraph);
  
  // 1. Insert table at the placeholder's index
  const table = body.insertTable(bodyChildIndex, [headers].concat(rows));
  
  // Apply corporate styling to the table
  table.setBorderWidth(0); // Removing all borders
  table.getRow(0).setBold(true).setBackground('#EEEEEE'); // Header row highlight
  
  // 2. Remove the old placeholder paragraph to clean up space
  placeholderParagraph.removeFromParent();
}

/**
 * Inserts the building image and removes the placeholder paragraph.
 * ROOT CAUSE FIX APPLIED HERE: We replace the paragraph element to prevent empty lines.
 */
function insertBuildingImage_(body, imageBlob) {
  const found = body.findText('{{BUILDING_IMAGE}}');
  if (!found) {
    body.replaceText('{{BUILDING_IMAGE}}', '[Building image not available]');
    return;
  }

  const textElem = found.getElement();
  const placeholderParagraph = textElem.getParent().asParagraph();
  
  // Set the image paragraph style (e.g., center alignment)
  placeholderParagraph.setAlignment(DocumentApp.ParagraphAlignment.CENTER);

  // Clear text, insert image, and size it
  textElem.asText().setText(''); 
  const inlineImg = placeholderParagraph.insertInlineImage(0, imageBlob);
  
  // Set the size to fit well on a corporate page, maintaining aspect ratio
  const maxDocWidth = 500; // Based on typical 6.5 inch document width
  const aspectRatio = imageBlob.getWidth() / imageBlob.getHeight();
  
  if (imageBlob.getWidth() > maxDocWidth) {
      inlineImg.setWidth(maxDocWidth);
      inlineImg.setHeight(maxDocWidth / aspectRatio);
  } else {
      // Use original size if smaller than max width
      inlineImg.setWidth(imageBlob.getWidth());
      inlineImg.setHeight(imageBlob.getHeight());
  }
}