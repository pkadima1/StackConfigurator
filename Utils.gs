/*****************************************************************************
 * UTILS.GS - Utility Functions
 * 
 * Purpose: Shared utility functions used across multiple modules.
 * Contains formatting, file operations, and helper functions.
 *****************************************************************************/

/**********************
 * FORMATTING UTILITIES
 **********************/

/**
 * Formats a numeric value as currency string.
 * @param {number} value The numeric value to format.
 * @returns {string} Formatted currency string (e.g., "$ 1,234").
 */
function formatCurrency_(value) {
  return '$ ' + value.toLocaleString('en-US', { maximumFractionDigits: 0 });
}

/**
 * Formats a date using the script's timezone.
 * @param {Date} date The date to format (defaults to now).
 * @param {string} format The date format string (defaults to 'yyyy-MM-dd').
 * @returns {string} Formatted date string.
 */
function formatDate_(date = new Date(), format = 'yyyy-MM-dd') {
  return Utilities.formatDate(date, Session.getScriptTimeZone(), format);
}

/**
 * Formats a timestamp for file naming.
 * @returns {string} Timestamp string (e.g., "20250120-143000").
 */
function formatTimestamp_() {
  return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyyMMdd-HHmmss');
}

/**********************
 * FILE OPERATIONS
 **********************/

/**
 * Moves a file to the output folder if configured.
 * @param {GoogleAppsScript.Drive.File} file The file to move.
 * @returns {boolean} True if moved successfully, false otherwise.
 */
function moveToOutputFolder_(file) {
  if (!OUTPUT_FOLDER_ID || OUTPUT_FOLDER_ID === 'PASTE_YOUR_OUTPUT_FOLDER_ID_HERE') {
    return false;
  }
  
  try {
    const folder = DriveApp.getFolderById(OUTPUT_FOLDER_ID);
    folder.addFile(file);
    DriveApp.getRootFolder().removeFile(file);
    return true;
  } catch (e) {
    Logger.log('Could not move to folder: ' + e.message);
    return false;
  }
}

/**********************
 * PLACEHOLDER REPLACEMENT
 **********************/

/**
 * Replaces a placeholder in the document body with a value.
 * Handles both {{PLACEHOLDER}} and ((PLACEHOLDER)) formats.
 * @param {GoogleAppsScript.Document.Body} body The document body.
 * @param {string} placeholder The placeholder name (without brackets).
 * @param {string} value The replacement value.
 */
function replacePlaceholder_(body, placeholder, value) {
  body.replaceText('{{' + placeholder + '}}', value);
  body.replaceText('\\(\\(' + placeholder + '\\)\\)', value);
}

/**
 * Finds a placeholder in the document body.
 * Handles both {{PLACEHOLDER}} and ((PLACEHOLDER)) formats.
 * @param {GoogleAppsScript.Document.Body} body The document body.
 * @param {string} placeholder The placeholder name (without brackets).
 * @returns {GoogleAppsScript.Document.RangeElement|null} The range element or null if not found.
 */
function findPlaceholder_(body, placeholder) {
  let found = body.findText('{{' + placeholder + '}}');
  if (!found) {
    found = body.findText('\\(\\(' + placeholder + '\\)\\)');
  }
  return found;
}

/**********************
 * ELEMENT OPERATIONS
 **********************/

/**
 * Safely removes an element from its parent with error handling.
 * @param {GoogleAppsScript.Document.Element} element The element to remove.
 * @param {string} errorMessage Optional error message for logging.
 * @returns {boolean} True if removed successfully, false otherwise.
 */
function safeRemoveElement_(element, errorMessage = 'Could not remove element') {
  try {
    element.removeFromParent();
    return true;
  } catch (e) {
    Logger.log(errorMessage + ': ' + e.message);
    return false;
  }
}

/**
 * Checks if a paragraph has real content (images, drawings, etc.).
 * @param {GoogleAppsScript.Document.Paragraph} paragraph The paragraph to check.
 * @returns {boolean} True if paragraph has real content, false otherwise.
 */
function hasRealContent_(paragraph) {
  const numChildren = paragraph.getNumChildren();
  for (let j = 0; j < numChildren; j++) {
    const child = paragraph.getChild(j);
    const childType = child.getType();
    if (childType === DocumentApp.ElementType.INLINE_IMAGE ||
        childType === DocumentApp.ElementType.INLINE_DRAWING) {
      return true;
    }
  }
  return false;
}

