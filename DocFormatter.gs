/*****************************************************************************
 * DOCFORMATTER.GS - Document Formatting and Layout
 * 
 * Purpose: Handles professional document formatting, spacing, headers, and
 * layout optimization. Ensures consistent, corporate-style presentation.
 *****************************************************************************/

/**********************
 * DOCUMENT FORMATTING
 **********************/

/**
 * Formats the entire document with professional spacing and headers.
 * Applies consistent styling to all sections.
 * @param {GoogleAppsScript.Document.Body} body The document body.
 */
function formatDocumentLayout_(body) {
  const numChildren = body.getNumChildren();
  let lastElementType = null;
  
  for (let i = 0; i < numChildren; i++) {
    const element = body.getChild(i);
    
    if (element.getType() === DocumentApp.ElementType.PARAGRAPH) {
      const paragraph = element.asParagraph();
      const text = paragraph.getText().trim();
      
      // Skip empty paragraphs (they'll be handled by cleanup)
      if (!text && !hasRealContent_(paragraph)) {
        continue;
      }
      
      // Format section headers (e.g., "Module Breakdown", "Totals", "Building Image")
      if (isSectionHeader_(text)) {
        formatSectionHeader_(paragraph);
        lastElementType = 'header';
      } 
      // Format totals section
      else if (isTotalsSection_(paragraph)) {
        formatTotalsSection_(paragraph);
        lastElementType = 'totals';
      }
      // Format regular paragraphs
      else {
        formatParagraph_(paragraph, lastElementType);
        lastElementType = 'paragraph';
      }
    } 
    else if (element.getType() === DocumentApp.ElementType.TABLE) {
      const table = element.asTable();
      formatTableSpacing_(table, body, i);
      lastElementType = 'table';
    }
    else if (element.getType() === DocumentApp.ElementType.PAGE_BREAK) {
      lastElementType = 'pagebreak';
    }
  }
}

/**
 * Checks if a text string is a section header.
 * @param {string} text The text to check.
 * @returns {boolean} True if it's a section header.
 */
function isSectionHeader_(text) {
  const headerPatterns = [
    /^Building Summary/i,         // Top header: "Building Summary - NAME"
    /^Module Breakdown$/i,
    /^Module Breakdown:/i,
    /^Totals$/i,
    /^Totals:/i,
    /^Building Image$/i,
    /^Building Image:/i,
    /^Building Illustrative Image$/i,
    /^Building Illustrative Image:/i,
    /^Building Visualization$/i,
    /^Summary$/i,
    /^Summary:/i
  ];
  
  return headerPatterns.some(pattern => pattern.test(text));
}

/**
 * Checks if a paragraph contains totals information.
 * @param {GoogleAppsScript.Document.Paragraph} paragraph The paragraph to check.
 * @returns {boolean} True if it contains totals.
 */
function isTotalsSection_(paragraph) {
  const text = paragraph.getText().trim();
  return /^Total (Cost|Sales|Price|Weight)/i.test(text) || 
         /^Total Cost:|Total Sales:|Total Weight:/i.test(text);
}

/**
 * Formats a section header paragraph following Google Docs heading structure.
 * Uses Heading 2 style for clear section hierarchy and readability.
 * @param {GoogleAppsScript.Document.Paragraph} paragraph The header paragraph.
 */
function formatSectionHeader_(paragraph) {
  try {
    const text = paragraph.getText().trim();
    const isImageHeader = /^Building (Illustrative )?Image/i.test(text);
    
    // Use Google Docs Heading 2 style (creates clear document structure)
    paragraph.setHeading(DocumentApp.ParagraphHeading.HEADING2);
    
    // Set font size (readable and professional)
    paragraph.setFontSize(FONT_SIZE_HEADING);
    
    // Heading 2 is bold by default, but ensure it
    paragraph.setBold(true);
    
    // Special spacing for "Building Illustrative Image" header
    if (isImageHeader) {
      // Add extra spacing below for better UX readability
      paragraph.setSpacingBefore(SPACING_BEFORE_HEADING);
      paragraph.setSpacingAfter(SPACING_AFTER_HEADING + 6); // Extra 6pt spacing below
    } else {
      // Normal spacing for other headers
      paragraph.setSpacingBefore(SPACING_BEFORE_HEADING);
      paragraph.setSpacingAfter(SPACING_AFTER_HEADING);
    }
    
    // Left-aligned for clean, professional look
    paragraph.setAlignment(DocumentApp.ParagraphAlignment.LEFT);
    
    // Ensure consistent line spacing (reduced for single-page fit)
    paragraph.setLineSpacing(1.0); // Compact line spacing
  } catch (e) {
    Logger.log('Could not format section header: ' + e.message);
  }
}

/**
 * Formats a totals section paragraph with simple, readable styling.
 * @param {GoogleAppsScript.Document.Paragraph} paragraph The totals paragraph.
 */
function formatTotalsSection_(paragraph) {
  try {
    // Keep as normal paragraph (not a heading)
    paragraph.setHeading(DocumentApp.ParagraphHeading.NORMAL);
    
    // Set readable font size
    paragraph.setFontSize(FONT_SIZE_TOTALS);
    
    // Format totals with bold and green color (brand color #0B6A53)
    const text = paragraph.getText();
    if (text.match(/^Total (Cost|Sales|Price|Weight)/i)) {
      paragraph.setBold(true);
      
      // Set text color to brand green (#0B6A53)
      const textRange = paragraph.editAsText();
      textRange.setForegroundColor('#0B6A53'); // Brand green color matching logo
    }
    
    // Simple spacing: minimal before, normal after
    paragraph.setSpacingBefore(SPACING_TOTALS_ITEM);
    paragraph.setSpacingAfter(PARAGRAPH_SPACING_AFTER);
    
    // Left-aligned for clean presentation
    paragraph.setAlignment(DocumentApp.ParagraphAlignment.LEFT);
    
    // Consistent line spacing
    paragraph.setLineSpacing(1.0);
  } catch (e) {
    Logger.log('Could not format totals section: ' + e.message);
  }
}

/**
 * Formats a regular paragraph with simple, clean styling following Google Docs standards.
 * @param {GoogleAppsScript.Document.Paragraph} paragraph The paragraph to format.
 * @param {string} lastElementType The type of the previous element.
 */
function formatParagraph_(paragraph, lastElementType) {
  try {
    // Ensure normal paragraph style (not a heading)
    paragraph.setHeading(DocumentApp.ParagraphHeading.NORMAL);
    
    // Set readable font size (Google Docs default)
    paragraph.setFontSize(FONT_SIZE_NORMAL);
    
    // Simple spacing based on context
    if (lastElementType === 'header') {
      // Content immediately after heading
      paragraph.setSpacingBefore(PARAGRAPH_SPACING_NORMAL);
      paragraph.setSpacingAfter(PARAGRAPH_SPACING_AFTER);
    } else if (lastElementType === 'table') {
      // Content after table
      paragraph.setSpacingBefore(SPACING_TABLE_AFTER);
      paragraph.setSpacingAfter(PARAGRAPH_SPACING_AFTER);
    } else {
      // Regular paragraph spacing
      paragraph.setSpacingBefore(PARAGRAPH_SPACING_NORMAL);
      paragraph.setSpacingAfter(PARAGRAPH_SPACING_AFTER);
    }
    
    // Left-aligned for readability
    paragraph.setAlignment(DocumentApp.ParagraphAlignment.LEFT);
    
    // Standard line spacing for readability
    paragraph.setLineSpacing(1.0);
  } catch (e) {
    Logger.log('Could not format paragraph: ' + e.message);
  }
}

/**
 * Formats spacing around a table for clean, readable layout.
 * Ensures proper separation from surrounding content.
 * @param {GoogleAppsScript.Document.Table} table The table to format.
 * @param {GoogleAppsScript.Document.Body} body The document body.
 * @param {number} tableIndex The index of the table in the body.
 */
function formatTableSpacing_(table, body, tableIndex) {
  try {
    // Set spacing before table (from previous paragraph/heading)
    if (tableIndex > 0) {
      const prevElement = body.getChild(tableIndex - 1);
      if (prevElement.getType() === DocumentApp.ElementType.PARAGRAPH) {
        const prevPara = prevElement.asParagraph();
        // If previous is a heading, use heading spacing, otherwise use table spacing
        const prevHeading = prevPara.getHeading();
        if (prevHeading !== DocumentApp.ParagraphHeading.NORMAL) {
          // Previous is a heading - minimal space (already handled by heading spacing)
          prevPara.setSpacingAfter(SPACING_AFTER_HEADING);
        } else {
          // Previous is a paragraph - normal table spacing
          prevPara.setSpacingAfter(SPACING_TABLE_BEFORE);
        }
      }
    }
    
    // Set spacing after table (to next paragraph/heading)
    if (tableIndex < body.getNumChildren() - 1) {
      const nextElement = body.getChild(tableIndex + 1);
      if (nextElement.getType() === DocumentApp.ElementType.PARAGRAPH) {
        const nextPara = nextElement.asParagraph();
        // Check if next is a heading
        const nextHeading = nextPara.getHeading();
        if (nextHeading !== DocumentApp.ParagraphHeading.NORMAL) {
          // Next is a heading - use section spacing
          nextPara.setSpacingBefore(SPACING_BEFORE_HEADING);
        } else {
          // Next is a paragraph - normal table spacing
          nextPara.setSpacingBefore(SPACING_TABLE_AFTER);
        }
      }
    }
  } catch (e) {
    Logger.log('Could not format table spacing: ' + e.message);
  }
}

/**
 * Formats spacing around an image paragraph for clean presentation.
 * Centers the image and ensures proper spacing from surrounding content.
 * @param {GoogleAppsScript.Document.Paragraph} paragraph The paragraph containing the image.
 */
function formatImageParagraph_(paragraph) {
  try {
    // Ensure it's not a heading
    paragraph.setHeading(DocumentApp.ParagraphHeading.NORMAL);
    
    // Simple, balanced spacing
    paragraph.setSpacingBefore(SPACING_IMAGE_BEFORE);
    paragraph.setSpacingAfter(SPACING_IMAGE_AFTER);
    
    // Center alignment for visual appeal
    paragraph.setAlignment(DocumentApp.ParagraphAlignment.CENTER);
    
    // Standard line spacing
    paragraph.setLineSpacing(1.0);
  } catch (e) {
    Logger.log('Could not format image paragraph: ' + e.message);
  }
}

/**
 * Final optimization pass to ensure clean, consistent spacing throughout the document.
 * Follows Google Docs structure for simple, readable, publish-ready formatting.
 * @param {GoogleAppsScript.Document.Body} body The document body.
 */
function optimizeElementSpacing_(body) {
  const numChildren = body.getNumChildren();
  
  for (let i = 0; i < numChildren; i++) {
    const element = body.getChild(i);
    const prevElement = i > 0 ? body.getChild(i - 1) : null;
    const nextElement = i < numChildren - 1 ? body.getChild(i + 1) : null;
    
    if (element.getType() === DocumentApp.ElementType.PARAGRAPH) {
      const paragraph = element.asParagraph();
      const text = paragraph.getText().trim();
      
      // Skip empty paragraphs (handled by cleanup)
      if (!text && !hasRealContent_(paragraph)) {
        continue;
      }
      
      try {
        const heading = paragraph.getHeading();
        
        // For headings: ensure proper section separation
        if (heading !== DocumentApp.ParagraphHeading.NORMAL) {
          paragraph.setSpacingBefore(SPACING_BEFORE_HEADING);
          paragraph.setSpacingAfter(SPACING_AFTER_HEADING);
        } else {
          // For normal paragraphs: adjust based on context
          if (prevElement && prevElement.getType() === DocumentApp.ElementType.PARAGRAPH) {
            const prevPara = prevElement.asParagraph();
            const prevHeading = prevPara.getHeading();
            if (prevHeading !== DocumentApp.ParagraphHeading.NORMAL) {
              // Follows a heading - minimal spacing
              paragraph.setSpacingBefore(PARAGRAPH_SPACING_NORMAL);
            }
          }
          
          // Adjust spacing after based on next element
          if (nextElement) {
            if (nextElement.getType() === DocumentApp.ElementType.TABLE) {
              paragraph.setSpacingAfter(SPACING_TABLE_BEFORE);
            } else if (nextElement.getType() === DocumentApp.ElementType.PARAGRAPH) {
              const nextPara = nextElement.asParagraph();
              const nextHeading = nextPara.getHeading();
              if (nextHeading !== DocumentApp.ParagraphHeading.NORMAL) {
                // Next is a heading - minimal spacing (heading has its own spacing)
                paragraph.setSpacingAfter(PARAGRAPH_SPACING_NORMAL);
              }
            }
          }
        }
      } catch (e) {
        Logger.log('Could not optimize spacing: ' + e.message);
      }
    }
  }
}

