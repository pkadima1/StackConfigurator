/*****************************************************************************
 * CONFIG.GS - Configuration Constants
 * 
 * Purpose: Centralized configuration constants for the Stack Modular Configurator.
 * All configurable values (sheet names, template IDs, folder IDs, etc.) are
 * defined here for easy maintenance and updates.
 *****************************************************************************/

/**********************
 * SHEET NAMES
 **********************/
const CONFIG_SHEET = 'Config';
const INPUT_SHEET = 'Input';

/**********************
 * TEMPLATE & FOLDER IDs
 * --- UPDATE THESE WITH YOUR ACTUAL IDs ---
 **********************/
const DOC_TEMPLATE_ID = '1lbCqJCYEEe7GY53AL2BgQUBpsh7Rqw_ebO4LG1OmWSk'; // Stack_Building_Template Doc ID
const SLIDES_TEMPLATE_ID = '1TuEpurAWIobgfOKnjzZZUSL4O9oUXeaKBo5PSqI6tRo'; // Stack_Building_Slide_Template ID
const OUTPUT_FOLDER_ID = '1reg_AWIpRW9XX8e7oAcFeOtEGwPz-tIu'; // 'Stack Modular' Folder ID

/**********************
 * DOCUMENT SETTINGS
 **********************/
const DOC_MARGIN_TOP = 36;     // Points (72 = 1 inch, 36 = 0.5 inch)
const DOC_MARGIN_BOTTOM = 36;  // Reduced for better space usage
const DOC_MARGIN_LEFT = 54;    // Points (0.75 inch) - professional look
const DOC_MARGIN_RIGHT = 54;   // Balanced left-right margins

/**********************
 * SPACING & FORMATTING
 * Following Google Docs standard structure for clean, publishable documents
 **********************/

// Paragraph spacing (simple and consistent)
const PARAGRAPH_SPACING_NORMAL = 0;      // Standard paragraph spacing
const PARAGRAPH_SPACING_AFTER = 6;       // Spacing after paragraphs
const PARAGRAPH_SPACING_SECTION = 12;    // Spacing after section headers

// Section spacing (follows Google Docs heading structure)
const SPACING_BEFORE_HEADING = 8;        // Space before heading (reduced for compact layout)
const SPACING_AFTER_HEADING = 4;         // Space after heading (minimal, before content)
const SPACING_TABLE_BEFORE = 6;          // Space before tables (compact)
const SPACING_TABLE_AFTER = 12;          // Space after tables (section separation)
const SPACING_IMAGE_BEFORE = 12;         // Space before images (visual separation)
const SPACING_IMAGE_AFTER = 12;          // Space after images (visual separation)
const SPACING_TOTALS_ITEM = 3;           // Space between totals lines (compact)

// Font sizes (simple, readable)
const FONT_SIZE_NORMAL = 11;             // Normal body text (Google Docs default)
const FONT_SIZE_HEADING = 16;            // Section headings (Google Docs Heading 2 style)
const FONT_SIZE_TABLE_HEADER = 10;       // Table header font size
const FONT_SIZE_TABLE_DATA = 10;         // Table data font size (readable)
const FONT_SIZE_TOTALS = 11;             // Totals section font size

// Table styling (clean and simple)
const TABLE_BORDER_WIDTH = 1;            // Clean table borders
const TABLE_HEADER_BG_COLOR = '#F5F5F5'; // Subtle header background
const TABLE_CELL_PADDING = 4;            // Cell padding for readability

/**********************
 * MODULE TYPES
 **********************/
const MODULE_TYPES = ['A', 'B', 'C', 'D', 'E'];
const MAX_MODULE_QUANTITY = 100; // Maximum modules per type allowed

/**********************
 * INPUT SHEET STRUCTURE
 **********************/
const INPUT_BUILDING_NAME_CELL = 'B1';
const INPUT_QUANTITY_ROW = 4;        // Row 4
const INPUT_QUANTITY_COLUMNS = ['A', 'B', 'C', 'D', 'E']; // Columns A-E

/**********************
 * GEMINI AI INTEGRATION
 * Premium building visualization using Google's Gemini 2.5 Flash API
 **********************/

// API Configuration
const GEMINI_API_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models/';
const GEMINI_MODEL_NAME = 'gemini-2.5-flash-image';  // Gemini 2.5 Flash with native image generation support

// Image Generation with Imagen 3
const IMAGEN_API_ENDPOINT = 'https://us-central1-aiplatform.googleapis.com/v1/projects/';
const IMAGEN_MODEL = 'imagegeneration@006';  // Imagen 3 model
const USE_IMAGEN_FOR_IMAGES = false;  // Set to true when you have Imagen access

// Image Generation Settings
const GEMINI_IMAGE_WIDTH = 1200;      // High resolution for professional output
const GEMINI_IMAGE_HEIGHT = 800;      // 3:2 aspect ratio (landscape)
const GEMINI_MAX_RETRIES = 2;         // API retry attempts on failure
const GEMINI_TIMEOUT = 30000;         // 30 second timeout for API calls

// Feature Toggle
const USE_GEMINI_PREMIUM = false;     // Set to true to use Gemini by default (requires API key)

/**
 * Retrieves the Gemini API key from Script Properties.
 * This keeps the API key secure and out of the source code.
 * 
 * To set your API key:
 * 1. Go to: https://aistudio.google.com/app/apikey
 * 2. Create a new API key
 * 3. In Apps Script Editor: Project Settings > Script Properties
 * 4. Add property: GEMINI_API_KEY = your_api_key_here
 * 
 * @returns {string|null} The API key, or null if not configured
 */
function getGeminiApiKey() {
  try {
    const properties = PropertiesService.getScriptProperties();
    const apiKey = properties.getProperty('GEMINI_API_KEY');
    
    if (!apiKey || apiKey.trim() === '') {
      Logger.log('Warning: GEMINI_API_KEY not configured in Script Properties');
      return null;
    }
    
    return apiKey;
  } catch (e) {
    Logger.log('Error retrieving Gemini API key: ' + e.message);
    return null;
  }
}

