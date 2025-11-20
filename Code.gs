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
 * Adds a custom menu to the Google Sheet with multiple PDF generation options.
 * - Standard: Uses Google Slides (free, fast, programmatic)
 * - Premium: Uses Gemini AI (requires API key, artistic rendering)
 * - Settings: Configure Gemini API key
 */
function onOpen() {
  const ui = SpreadsheetApp.getUi();
  const menu = ui.createMenu('Stack Modular 🏗️')
    .addItem('📄 Generate PDF (Standard)', 'generateBuildingPdfStandard')
    .addSeparator();
  
  // Only show Premium option if Gemini is available
  if (isGeminiAvailable()) {
    menu.addItem('✨ Generate PDF (Premium AI)', 'generateBuildingPdfPremium')
      .addSeparator();
  }
  
  menu.addItem('⚙️ Configure Gemini API', 'showGeminiSettings')
    .addItem('🧪 Test Gemini Connection', 'testGeminiConnectionMenu')
    .addToUi();
}

/**
 * Generates building PDF using the standard Google Slides method.
 * This is the original, free, fast approach with programmatic rendering.
 */
function generateBuildingPdfStandard() {
  generateBuildingPdf_(false); // useGemini = false
}

/**
 * Generates building PDF using premium Gemini AI image generation.
 * Requires API key configuration. Falls back to standard if unavailable.
 */
function generateBuildingPdfPremium() {
  if (!isGeminiAvailable()) {
    const ui = SpreadsheetApp.getUi();
    ui.alert(
      'Gemini API Not Configured',
      'Please configure your Gemini API key first:\n\n' +
      '1. Go to: https://aistudio.google.com/app/apikey\n' +
      '2. Create a new API key\n' +
      '3. Use "Configure Gemini API" menu option to save it',
      ui.ButtonSet.OK
    );
    return;
  }
  
  generateBuildingPdf_(true); // useGemini = true
}

/**
 * Main function to orchestrate PDF generation with either standard or premium rendering.
 * @param {boolean} useGemini - If true, uses Gemini AI; if false, uses Google Slides
 */
function generateBuildingPdf_(useGemini) {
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

    // 3. Create the building image as a blob
    const renderMode = useGemini ? 'Premium AI' : 'Standard';
    Logger.log('Rendering mode: ' + renderMode);
    
    ui.showSidebar(
      HtmlService.createHtmlOutput(
        '<p>Generating building visualization (' + renderMode + ')... Please wait.</p>'
      ).setHeight(60)
    );
    
    let imageBlob = null;
    
    // Try Gemini first if requested
    if (useGemini) {
      Logger.log('Attempting Gemini AI image generation...');
      imageBlob = generateBuildingImageWithGemini_(modules, buildingName);
      
      if (!imageBlob) {
        Logger.log('Gemini failed, falling back to Google Slides');
        ui.showSidebar(
          HtmlService.createHtmlOutput(
            '<p>⚠️ AI generation unavailable. Using standard rendering...</p>'
          ).setHeight(60)
        );
        Utilities.sleep(2000); // Brief pause for user to see message
      }
    }
    
    // Fallback to Slides if Gemini not used or failed
    if (!imageBlob) {
      Logger.log('Using Google Slides for image generation');
      imageBlob = createBuildingImageBlob_(modules);
    }

    // 4. Generate the Doc + PDF
    const pdfFile = createPdfFromTemplate_(buildingName, lineItems, totals, imageBlob);

    ui.showSidebar(HtmlService.createHtmlOutput('<p>✅ Complete!</p>').setHeight(30));
    
    const successMessage = useGemini && imageBlob ? 
      'PDF generated with Premium AI visualization!' :
      'PDF generated with Standard visualization!';
    
    ui.alert(
      'Success! ' + successMessage,
      `Report: ${pdfFile.getName()}\nLocation: ${pdfFile.getUrl()}`,
      ui.ButtonSet.OK
    );

  } catch (e) {
    // Centralized error handling
    Logger.log('ERROR in generateBuildingPdf_: ' + e.message);
    Logger.log('Stack trace: ' + e.stack);
    ui.alert('ERROR: PDF Generation Failed', e.message, ui.ButtonSet.OK);
  }
}

/**********************
 * GEMINI CONFIGURATION UI
 **********************/

/**
 * Shows a dialog for users to configure their Gemini API key.
 * The key is stored securely in Script Properties.
 */
function showGeminiSettings() {
  const ui = SpreadsheetApp.getUi();
  
  const currentKey = getGeminiApiKey();
  const keyStatus = currentKey ? '✅ API Key is configured' : '❌ No API key configured';
  
  const result = ui.prompt(
    'Configure Gemini API',
    keyStatus + '\n\n' +
    'Get your API key from:\nhttps://aistudio.google.com/app/apikey\n\n' +
    'Enter your Gemini API key:',
    ui.ButtonSet.OK_CANCEL
  );
  
  if (result.getSelectedButton() === ui.Button.OK) {
    const apiKey = result.getResponseText().trim();
    
    if (apiKey === '') {
      ui.alert('API key cannot be empty', ui.ButtonSet.OK);
      return;
    }
    
    try {
      PropertiesService.getScriptProperties().setProperty('GEMINI_API_KEY', apiKey);
      ui.alert(
        'Success!',
        'Gemini API key has been saved.\n\n' +
        'You can now use "Generate PDF (Premium AI)" option.',
        ui.ButtonSet.OK
      );
    } catch (e) {
      ui.alert('Error saving API key: ' + e.message, ui.ButtonSet.OK);
    }
  }
}

/**
 * Tests the Gemini API connection and displays the result to the user.
 * This version works when called from the spreadsheet menu.
 */
function testGeminiConnectionMenu() {
  try {
    const ui = SpreadsheetApp.getUi();
    
    if (!isGeminiAvailable()) {
      ui.alert(
        'API Not Configured',
        'Please configure your Gemini API key first using "Configure Gemini API" option.',
        ui.ButtonSet.OK
      );
      return;
    }
    
    ui.showSidebar(
      HtmlService.createHtmlOutput('<p>Testing Gemini API connection... Please wait.</p>').setHeight(50)
    );
    
    const success = testGeminiConnection();
    
    if (success) {
      ui.alert(
        '✅ Connection Successful',
        'Gemini API is working correctly!\n\n' +
        'You can now generate premium AI-powered building visualizations.',
        ui.ButtonSet.OK
      );
    } else {
      ui.alert(
        '❌ Connection Failed',
        'Could not connect to Gemini API.\n\n' +
        'Please check:\n' +
        '1. Your API key is correct\n' +
        '2. You have API quota available\n' +
        '3. Your network connection is working\n\n' +
        'Check Execution logs for details:\nExtensions → Apps Script → Executions',
        ui.ButtonSet.OK
      );
    }
  } catch (e) {
    Logger.log('Error in testGeminiConnectionMenu: ' + e.message);
    // If UI not available, just log
    if (e.message.includes('getUi')) {
      Logger.log('Note: This function must be run from the spreadsheet menu, not the editor');
    }
  }
}

/**
 * Direct test function that can be run from Apps Script editor.
 * Use this for debugging - no UI, just logs.
 */
function testGeminiConnectionDirect() {
  Logger.log('=== DIRECT API TEST (No UI) ===');
  
  if (!isGeminiAvailable()) {
    Logger.log('❌ FAIL: No API key configured');
    return false;
  }
  
  const success = testGeminiConnection();
  
  if (success) {
    Logger.log('✅ SUCCESS: Gemini API connection working!');
  } else {
    Logger.log('❌ FAIL: Gemini API connection failed. Check logs above for details.');
  }
  
  return success;
}
