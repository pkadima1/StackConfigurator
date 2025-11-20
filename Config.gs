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
const DOC_MARGIN_TOP = 20;     // Points (72 = 1 inch)
const DOC_MARGIN_BOTTOM = 20;
const DOC_MARGIN_LEFT = 40;
const DOC_MARGIN_RIGHT = 40;

/**********************
 * SPACING & FORMATTING
 * Following Google Docs standard structure for clean, publishable documents
 **********************/

// Paragraph spacing (simple and consistent)
const PARAGRAPH_SPACING_NORMAL = 0;      // Standard paragraph spacing
const PARAGRAPH_SPACING_AFTER = 6;       // Spacing after paragraphs
const PARAGRAPH_SPACING_SECTION = 12;    // Spacing after section headers

// Section spacing (follows Google Docs heading structure)
const SPACING_BEFORE_HEADING = 12;       // Space before heading (section separation)
const SPACING_AFTER_HEADING = 6;         // Space after heading (before content)
const SPACING_TABLE_BEFORE = 6;          // Space before tables (compact)
const SPACING_TABLE_AFTER = 12;          // Space after tables (section separation)
const SPACING_IMAGE_BEFORE = 12;         // Space before images (visual separation)
const SPACING_IMAGE_AFTER = 12;          // Space after images (visual separation)
const SPACING_TOTALS_ITEM = 4;           // Space between totals lines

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

