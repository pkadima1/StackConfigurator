/*****************************************************************************
 * DOCBUILDER.GS - Document Building and PDF Generation
 * 
 * Purpose: Handles Google Docs template manipulation, placeholder replacement,
 * content insertion (tables, images), and PDF export. Orchestrates the
 * document building process.
 *****************************************************************************/

/**********************
 * DOCUMENT SETTINGS
 **********************/
const IMAGE_MAX_WIDTH = 480; // Larger image for better visual impact and building detail

/**********************
 * PDF GENERATION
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
  if (!templateDoc) {
    throw new Error('Doc template not found. Please check DOC_TEMPLATE_ID.');
  }
  
  const timestamp = formatTimestamp_();
  const copyName = `Building - ${buildingName} - ${timestamp}`;
  const copyFile = templateDoc.makeCopy(copyName);

  // 2. Move to a folder if OUTPUT_FOLDER_ID is set
  moveToOutputFolder_(copyFile);

  // 3. Open and prepare the copy
  const doc = DocumentApp.openById(copyFile.getId());
  const body = doc.getBody();
  
  // Log the document URL for manual inspection
  Logger.log('Document copy created: ' + copyFile.getUrl());
  Logger.log('Document ID: ' + copyFile.getId());

  // 3a. CRITICAL: Remove "Building Summary" heading FIRST (before any replacements)
  // This must happen before placeholder replacement to catch heading in original state
  // The heading creates a blank first page in the PDF
  Logger.log('Step 3a: Removing Building Summary heading (BEFORE placeholder replacement)');
  removeBuildingSummaryHeading_(body, doc);

  // 4. Replace simple text placeholders (check both {{}} and (()) formats)
  Logger.log('Step 4: Replacing text placeholders');
  replacePlaceholder_(body, 'BUILDING_NAME', buildingName);
  
  const dateStr = formatDate_();
  replacePlaceholder_(body, 'DATE', dateStr);
  replacePlaceholder_(body, 'TOTAL_COST', formatCurrency_(totals.totalCost));
  replacePlaceholder_(body, 'TOTAL_SALES', formatCurrency_(totals.totalSales));
  // Handle TOTAL_SALE $ format variation
  body.replaceText('{{TOTAL_SALE.*?}}', formatCurrency_(totals.totalSales));
  replacePlaceholder_(body, 'TOTAL_WEIGHT', totals.totalWeight.toLocaleString('en-US') + ' lbs');

  // 5. Replace MODULE_TABLE placeholder with an actual table
  insertModuleTable_(body, lineItems);

  // 6. Insert image if available (check both placeholder formats)
  if (imageBlob) {
    insertBuildingImage_(body, imageBlob);
  } else {
    replacePlaceholder_(body, 'BUILDING_IMAGE', '[Building image not available]');
  }

  // 6a. Format document layout with professional spacing and headers
  // This applies consistent formatting to all sections
  formatDocumentLayout_(body);
  
  // 6b. Optimize spacing between elements for professional layout
  optimizeElementSpacing_(body);

  // 7. Clean up empty paragraphs, page breaks, and optimize spacing for single page
  cleanupDocumentForSinglePage_(body);
  
  // 8. Final pass: Remove any remaining page breaks at the start
  // This ensures content starts on page 1, not page 2
  removeLeadingPageBreaks_(body);

  // 9. Set document margins to minimize whitespace (in points: 72 = 1 inch)
  // This helps ensure content fits on a single page by reducing wasted space
  setDocumentMargins_(body);

  doc.saveAndClose();

  // 10. Export as PDF
  Logger.log('Step 10: Exporting as PDF');
  const pdfBlob = copyFile.getAs('application/pdf');
  const pdfName = copyName + '.pdf';
  const pdfFile = DriveApp.createFile(pdfBlob).setName(pdfName);

  // 11. Optionally move PDF to same folder
  moveToOutputFolder_(pdfFile);

  return pdfFile;
}

/**********************
 * CONTENT INSERTION
 **********************/

/**
 * Inserts the module table data and ensures the placeholder paragraph is removed.
 * Applies professional corporate styling to the table.
 * @param {GoogleAppsScript.Document.Body} body The document body.
 * @param {Array<Object>} lineItems Array of line item objects.
 */
function insertModuleTable_(body, lineItems) {
  // Find the placeholder - check both {{}} and (()) formats
  const found = findPlaceholder_(body, 'MODULE_TABLE');
  if (!found) return;

  const elem = found.getElement();
  const parent = elem.getParent();
  const parentIndex = body.getChildIndex(parent);
  
  // Clear placeholder text
  elem.asText().setText('');

  // Use compact table with essential columns only to save space
  const headers = ['Type', 'Label', 'Qty', 'Unit Cost', 'Sub Sales', 'Sub Weight'];
  const rows = lineItems.map(li => [
    li.type,
    li.label,
    li.qty.toString(),
    formatCurrency_(li.unitCost),
    formatCurrency_(li.subSales),
    li.subWeight.toLocaleString('en-US') + ' lbs'
  ]);

  // Insert table at the placeholder location
  const table = body.insertTable(parentIndex + 1, [headers].concat(rows));
  
  // Apply professional corporate styling
  table.setBorderWidth(TABLE_BORDER_WIDTH);
  table.setColumnWidth(0, 40);  // Type column - narrow
  table.setColumnWidth(1, 100); // Label column
  table.setColumnWidth(2, 40);  // Qty column - narrow
  table.setColumnWidth(3, 80);  // Unit Cost
  table.setColumnWidth(4, 80);  // Sub Sales
  table.setColumnWidth(5, 80);  // Sub Weight
  
  // Style header row with clean, readable formatting
  const headerRow = table.getRow(0);
  headerRow.setBackgroundColor(TABLE_HEADER_BG_COLOR);
  const numColumns = headers.length; // Use headers length instead of getNumColumns()
  for (let i = 0; i < numColumns; i++) {
    const cell = headerRow.getCell(i);
    const cellText = cell.editAsText();
    cellText.setBold(true);
    cellText.setFontSize(FONT_SIZE_TABLE_HEADER);
    // Middle vertical alignment for headers
    cell.setVerticalAlignment(DocumentApp.VerticalAlignment.MIDDLE);
    
    // Align header text based on column type
    try {
      const paragraphs = cell.getParagraphs();
      if (paragraphs.length > 0) {
        if (i >= 3) {
          // Numeric columns - right align headers
          paragraphs.forEach(para => {
            para.setAlignment(DocumentApp.HorizontalAlignment.RIGHT);
          });
        } else if (i === 2) {
          // Qty column - center align header
          paragraphs.forEach(para => {
            para.setAlignment(DocumentApp.HorizontalAlignment.CENTER);
          });
        } else {
          // Text columns - left align headers (default)
          paragraphs.forEach(para => {
            para.setAlignment(DocumentApp.HorizontalAlignment.LEFT);
          });
        }
      }
    } catch (e) {
      // If alignment fails, continue without it
      Logger.log('Could not set header alignment: ' + e.message);
    }
  }
  
  // Style data rows with clean, readable formatting
  for (let r = 1; r < table.getNumRows(); r++) {
    const row = table.getRow(r);
    for (let c = 0; c < numColumns; c++) {
      const cell = row.getCell(c);
      const cellText = cell.editAsText();
      cellText.setFontSize(FONT_SIZE_TABLE_DATA);
      // Middle vertical alignment for clean look
      cell.setVerticalAlignment(DocumentApp.VerticalAlignment.MIDDLE);
      
      // Align cell content: get paragraphs in cell and set their alignment
      try {
        const paragraphs = cell.getParagraphs();
        if (paragraphs.length > 0) {
          if (c >= 3) {
            // Columns 3, 4, 5 are numeric - right align
            paragraphs.forEach(para => {
              para.setAlignment(DocumentApp.HorizontalAlignment.RIGHT);
            });
          } else if (c === 2) {
            // Qty column - center align
            paragraphs.forEach(para => {
              para.setAlignment(DocumentApp.HorizontalAlignment.CENTER);
            });
          } else {
            // Type and Label columns - left align (default)
            paragraphs.forEach(para => {
              para.setAlignment(DocumentApp.HorizontalAlignment.LEFT);
            });
          }
        }
      } catch (e) {
        // If alignment fails, continue without it (formatting is optional)
        Logger.log('Could not set cell alignment: ' + e.message);
      }
    }
  }
  
  // Remove the placeholder paragraph if it's now empty
  if (parent.getText().trim() === '') {
    safeRemoveElement_(parent, 'Could not remove placeholder paragraph');
  }
}

/**
 * Inserts the building image and removes the placeholder paragraph.
 * @param {GoogleAppsScript.Document.Body} body The document body.
 * @param {GoogleAppsScript.Base.Blob} imageBlob The building image blob.
 */
function insertBuildingImage_(body, imageBlob) {
  // Check both placeholder formats: {{BUILDING_IMAGE}} and ((BUILDING_IMAGE))
  const search = findPlaceholder_(body, 'BUILDING_IMAGE');
  
  if (!search) {
    // Try replacing text as fallback
    replacePlaceholder_(body, 'BUILDING_IMAGE', '[Building image not available]');
    return;
  }

  const textElem = search.getElement();
  const parent = textElem.getParent();
  const idx = parent.getChildIndex(textElem);
  
  textElem.asText().setText(''); // remove placeholder text
  
  // Safely set paragraph alignment and spacing (parent might not be a paragraph)
  try {
    const paragraph = parent.asParagraph();
    if (paragraph) {
      // Apply professional image paragraph formatting
      formatImageParagraph_(paragraph);
    }
  } catch (e) {
    // Parent is not a paragraph (e.g., might be in a table cell)
    // Skip formatting but continue with image insertion
    Logger.log('Could not format image paragraph - parent is not a paragraph: ' + e.message);
    // Apply basic spacing as fallback
    try {
      parent.asParagraph().setAlignment(DocumentApp.ParagraphAlignment.CENTER);
    } catch (e2) {
      // Ignore
    }
  }
  
  // Insert image into the parent element
  const inlineImg = parent.insertInlineImage(idx, imageBlob);
  
  // Set compact size to fit on single page - smaller than before
  const originalWidth = inlineImg.getWidth();
  const originalHeight = inlineImg.getHeight();
  
  if (originalWidth && originalHeight) {
    const aspectRatio = originalWidth / originalHeight;
    if (originalWidth > IMAGE_MAX_WIDTH) {
      inlineImg.setWidth(IMAGE_MAX_WIDTH);
      inlineImg.setHeight(IMAGE_MAX_WIDTH / aspectRatio);
    } else {
      // Use original size if smaller than max width
      inlineImg.setWidth(originalWidth);
      inlineImg.setHeight(originalHeight);
    }
  }
  
  // Remove empty paragraph if placeholder was in its own paragraph
  if (parent.getText().trim() === '' && parent.getNumChildren() === 1) {
    safeRemoveElement_(parent, 'Could not remove empty image placeholder paragraph');
  }
}

