/*****************************************************************************
 * CODE.GS - Entry Point and Orchestration
 * 
 * Purpose: Application entry point and main orchestration. This file contains
 * only the menu creation and main workflow orchestration. All implementation
 * details are in specialized modules (DataParser, SlidesBuilder, DocBuilder, etc.).
 * 
 * GOAL: Generate a single, perfectly formatted, corporate-style PDF report
 * from Google Sheets input, using Google Docs for layout and Slides for
 * the building visualization image.
 * 
 * Dependencies:
 * 1. Advanced Service: Google Slides API must be ENABLED.
 * 2. Doc Template: Must have placeholders {{BUILDING_NAME}}, {{DATE}}, etc.
 * 3. Slides Template: Used only for generating the building image.
 *****************************************************************************/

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
    // 1. Read input data
    const inputSheet = ss.getSheetByName(INPUT_SHEET);
    if (!inputSheet) {
      throw new Error(`Input sheet not found: ${INPUT_SHEET}`);
    }

    const { buildingName, modules } = parseModuleQuantities_(inputSheet);

    if (modules.length === 0) {
      ui.alert(
        'Input Error',
        'Please enter at least one module quantity (1-100) in row 4 (columns A–E).',
        ui.ButtonSet.OK
      );
      return;
    }

    // 2. Read config & compute totals
    const configMap = getModuleConfigMap_(ss);
    const { lineItems, totals } = computeTotals_(modules, configMap);

    // 3. Create the building image as a blob (from Slides)
    ui.showSidebar(
      HtmlService.createHtmlOutput('<p>Generating building visualization... Please wait.</p>').setHeight(50)
    );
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
