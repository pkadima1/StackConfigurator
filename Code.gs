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
    .addItem('🎨 Open Configurator UI', 'showConfiguratorUI')
    .addSeparator()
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

    const successMessage = useGemini && imageBlob ? 
      'PDF generated with Premium AI visualization!' :
      'PDF generated with Standard visualization!';
    
    // Show success message with clickable PDF link in sidebar
    const pdfUrl = pdfFile.getUrl();
    const pdfName = pdfFile.getName();
    const htmlContent = `
      <div style="padding: 20px; font-family: Arial, sans-serif;">
        <h2 style="color: #0B6A53; margin-top: 0;">✅ Success!</h2>
        <p style="color: #1F2933; margin-bottom: 20px;">${successMessage}</p>
        <a href="${pdfUrl}" target="_blank" style="
          display: inline-block;
          padding: 12px 24px;
          background: #0B6A53;
          color: white;
          text-decoration: none;
          border-radius: 6px;
          font-weight: 600;
          font-size: 14px;
          box-shadow: 0 2px 4px rgba(11, 106, 83, 0.2);
          transition: all 0.3s;
        " onmouseover="this.style.background='#0D8A6B'; this.style.transform='translateY(-1px)'; this.style.boxShadow='0 4px 8px rgba(11, 106, 83, 0.3)';" 
           onmouseout="this.style.background='#0B6A53'; this.style.transform='translateY(0)'; this.style.boxShadow='0 2px 4px rgba(11, 106, 83, 0.2)';">
          📄 Open PDF: ${pdfName}
        </a>
        <p style="color: #64748B; font-size: 12px; margin-top: 15px;">
          Click the button above to open your PDF in a new tab.
        </p>
      </div>
    `;
    
    ui.showSidebar(HtmlService.createHtmlOutput(htmlContent).setWidth(400).setHeight(200));

  } catch (e) {
    // Centralized error handling
    Logger.log('ERROR in generateBuildingPdf_: ' + e.message);
    Logger.log('Stack trace: ' + e.stack);
    
    // Provide user-friendly error messages for common issues
    let errorMessage = e.message;
    if (e.message && e.message.includes('Limit Exceeded') && e.message.includes('Drive')) {
      errorMessage = 'Google Drive storage is full.\n\n' +
        'To fix this:\n' +
        '1. Free up space in Google Drive\n' +
        '2. Delete old files or empty Trash\n' +
        '3. Or upgrade your Google storage plan\n\n' +
        'The script needs space to create:\n' +
        '- A temporary document copy\n' +
        '- The final PDF file';
    }
    
    ui.alert('ERROR: PDF Generation Failed', errorMessage, ui.ButtonSet.OK);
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

/**********************
 * CONFIGURATOR UI FUNCTIONS
 **********************/

/**
 * Opens the Configurator UI sidebar for easy input.
 * This provides a user-friendly interface for entering building data.
 */
function showConfiguratorUI() {
  const html = HtmlService.createHtmlOutputFromFile('UI')
    .setWidth(400)
    .setHeight(600)
    .setTitle('Stack Modular Configurator');
  
  SpreadsheetApp.getUi().showSidebar(html);
}

/**
 * Loads current input data from the Input sheet.
 * Called by the UI to populate the form with existing values.
 * @returns {Object} Object with buildingName and module quantities
 */
function loadCurrentInputData() {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const inputSheet = ss.getSheetByName(INPUT_SHEET);
    
    if (!inputSheet) {
      return {
        buildingName: '',
        moduleA: 0,
        moduleB: 0,
        moduleC: 0,
        moduleD: 0,
        moduleE: 0
      };
    }
    
    // Read building name from B1
    const buildingName = inputSheet.getRange(INPUT_BUILDING_NAME_CELL).getValue() || '';
    
    // Read quantities from row 4, columns A-E
    const qtyRange = inputSheet.getRange(`${INPUT_QUANTITY_COLUMNS[0]}${INPUT_QUANTITY_ROW}:${INPUT_QUANTITY_COLUMNS[INPUT_QUANTITY_COLUMNS.length - 1]}${INPUT_QUANTITY_ROW}`);
    const qtyRow = qtyRange.getValues()[0];
    
    return {
      buildingName: String(buildingName),
      moduleA: Number(qtyRow[0]) || 0,
      moduleB: Number(qtyRow[1]) || 0,
      moduleC: Number(qtyRow[2]) || 0,
      moduleD: Number(qtyRow[3]) || 0,
      moduleE: Number(qtyRow[4]) || 0
    };
  } catch (e) {
    Logger.log('Error loading input data: ' + e.message);
    return {
      buildingName: '',
      moduleA: 0,
      moduleB: 0,
      moduleC: 0,
      moduleD: 0,
      moduleE: 0
    };
  }
}

/**
 * Saves input data to the sheet and generates PDF.
 * Called by the UI when user clicks Generate PDF button.
 * @param {Object} formData - Object with buildingName and module quantities
 * @param {boolean} usePremium - Whether to use Premium AI generation
 * @returns {Object} Result object with success status and message
 */
function saveInputDataAndGeneratePDF(formData, usePremium) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const inputSheet = ss.getSheetByName(INPUT_SHEET);
    
    if (!inputSheet) {
      throw new Error(`Input sheet not found: ${INPUT_SHEET}`);
    }
    
    // Validate inputs
    const buildingName = String(formData.buildingName || '').trim();
    if (!buildingName) {
      throw new Error('Building name cannot be empty');
    }
    
    const quantities = [
      Number(formData.moduleA) || 0,
      Number(formData.moduleB) || 0,
      Number(formData.moduleC) || 0,
      Number(formData.moduleD) || 0,
      Number(formData.moduleE) || 0
    ];
    
    // Validate quantities
    for (let i = 0; i < quantities.length; i++) {
      if (quantities[i] < 0 || quantities[i] > MAX_MODULE_QUANTITY) {
        throw new Error(`Module ${MODULE_TYPES[i]} quantity must be between 0 and ${MAX_MODULE_QUANTITY}`);
      }
    }
    
    // Check if at least one module has quantity > 0
    const totalModules = quantities.reduce((sum, qty) => sum + qty, 0);
    if (totalModules === 0) {
      throw new Error('Please enter at least one module quantity (greater than 0)');
    }
    
    // Save to sheet
    inputSheet.getRange(INPUT_BUILDING_NAME_CELL).setValue(buildingName);
    
    for (let i = 0; i < quantities.length; i++) {
      const col = INPUT_QUANTITY_COLUMNS[i];
      inputSheet.getRange(`${col}${INPUT_QUANTITY_ROW}`).setValue(quantities[i]);
    }
    
    // Generate PDF using existing function
    // We'll call the internal logic directly to avoid UI alerts
    try {
      // 1. Parse modules from saved data
      const modules = [];
      quantities.forEach((qty, i) => {
        if (qty > 0 && qty <= MAX_MODULE_QUANTITY) {
          modules.push({ type: MODULE_TYPES[i], qty: qty });
        }
      });
      
      // 2. Read config & compute totals
      const configMap = getModuleConfigMap_(ss);
      const { lineItems, totals } = computeTotals_(modules, configMap);
      
      // 3. Create the building image
      const renderMode = usePremium ? 'Premium AI' : 'Standard';
      Logger.log('Rendering mode: ' + renderMode);
      
      let imageBlob = null;
      
      // Try Gemini first if requested
      if (usePremium) {
        Logger.log('Attempting Gemini AI image generation...');
        imageBlob = generateBuildingImageWithGemini_(modules, buildingName);
        
        if (!imageBlob) {
          Logger.log('Gemini failed, falling back to Google Slides');
        }
      }
      
      // Fallback to Slides if Gemini not used or failed
      if (!imageBlob) {
        Logger.log('Using Google Slides for image generation');
        imageBlob = createBuildingImageBlob_(modules);
      }
      
      // 4. Generate the Doc + PDF
      const pdfFile = createPdfFromTemplate_(buildingName, lineItems, totals, imageBlob);
      
      const mode = usePremium && imageBlob ? 'Premium AI' : 'Standard';
      return {
        success: true,
        message: `PDF generated successfully using ${mode} mode!`,
        pdfUrl: pdfFile.getUrl(),
        pdfName: pdfFile.getName()
      };
      
    } catch (pdfError) {
      Logger.log('Error generating PDF: ' + pdfError.message);
      
      // Provide user-friendly error messages
      let errorMsg = pdfError.message;
      if (pdfError.message && pdfError.message.includes('Limit Exceeded') && pdfError.message.includes('Drive')) {
        errorMsg = 'Google Drive storage is full. Please free up space or upgrade your storage plan.';
      }
      
      throw new Error('PDF generation failed: ' + errorMsg);
    }
    
  } catch (e) {
    Logger.log('Error in saveInputDataAndGeneratePDF: ' + e.message);
    Logger.log('Stack trace: ' + e.stack);
    
    // Provide user-friendly error messages
    let errorMsg = e.message;
    if (e.message && e.message.includes('Limit Exceeded') && e.message.includes('Drive')) {
      errorMsg = 'Google Drive storage is full.\n\n' +
        'Solutions:\n' +
        '• Free up space in Google Drive\n' +
        '• Delete old files or empty Trash\n' +
        '• Upgrade your Google storage plan';
    }
    
    return {
      success: false,
      error: errorMsg
    };
  }
}
