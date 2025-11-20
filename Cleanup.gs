/*****************************************************************************
 * CLEANUP.GS - Document Cleanup and Formatting
 * 
 * Purpose: Removes unwanted elements (headings, page breaks, empty paragraphs)
 * and optimizes spacing to ensure single-page PDF output. Handles the blank
 * first page bug by removing problematic heading elements.
 *****************************************************************************/

/**********************
 * HEADING REMOVAL
 **********************/

/**
 * Removes the "Building Summary" heading element that creates a blank first page.
 * This heading appears in the Document tabs and causes content to start on page 2.
 * CRITICAL: This function must be called BEFORE any placeholder replacements to ensure
 * it catches the heading in its original state.
 * @param {GoogleAppsScript.Document.Body} body The document body.
 * @param {GoogleAppsScript.Document.Document} doc The document object (to check header/footer).
 */
function removeBuildingSummaryHeading_(body, doc) {
  Logger.log('=== STARTING AGGRESSIVE HEADING REMOVAL ===');
  const numChildren = body.getNumChildren();
  Logger.log('Document has ' + numChildren + ' children');
  
  // ULTRA-AGGRESSIVE APPROACH: Remove first 20 elements if they are headings, empty paragraphs, 
  // page breaks, or contain "Building Summary" - basically clear everything before real content
  let removalCount = 0;
  const maxRemovals = 20; // Safety limit
  
  while (body.getNumChildren() > 0 && removalCount < maxRemovals) {
    const firstChild = body.getChild(0);
    const elementType = firstChild.getType();
    let shouldRemove = false;
    let reason = '';
    
    // Check what type of element this is
    if (elementType === DocumentApp.ElementType.PAGE_BREAK) {
      shouldRemove = true;
      reason = 'PAGE_BREAK';
    } 
    else if (elementType === DocumentApp.ElementType.PARAGRAPH) {
      const paragraph = firstChild.asParagraph();
      const text = paragraph.getText().trim();
      const heading = paragraph.getHeading();
      const isHeading = (heading !== DocumentApp.ParagraphHeading.NORMAL);
      
      // Remove if ANY of these conditions are true:
      if (isHeading) {
        shouldRemove = true;
        reason = 'IS_HEADING (' + heading + ')';
      } else if (text === '') {
        shouldRemove = true;
        reason = 'EMPTY_PARAGRAPH';
      } else if (text.match(/^Building Summary/i)) {
        shouldRemove = true;
        reason = 'CONTAINS_BUILDING_SUMMARY';
      } else if (text.length < 3 && !hasRealContent_(paragraph)) {
        shouldRemove = true;
        reason = 'VERY_SHORT_TEXT';
      } else if (text.match(/^[\s\-_]*$/)) {
        shouldRemove = true;
        reason = 'ONLY_WHITESPACE_OR_DASHES';
      } else {
        // This looks like real content - stop removing
        Logger.log('Element 0: PARAGRAPH - KEEPING (real content): "' + text.substring(0, 50) + '"');
        break;
      }
      
      if (shouldRemove) {
        Logger.log('Element 0: PARAGRAPH - REMOVING (' + reason + '): "' + text.substring(0, 50) + '"');
      }
    }
    else if (elementType === DocumentApp.ElementType.TABLE) {
      // Found a table - this is real content, stop removing
      Logger.log('Element 0: TABLE - KEEPING (real content)');
      break;
    }
    else {
      // Unknown element type - log and stop to be safe
      Logger.log('Element 0: ' + elementType + ' - KEEPING (unknown type)');
      break;
    }
    
    // Remove the element if marked for removal
    if (shouldRemove) {
      try {
        // Try to clear paragraph content first
        if (elementType === DocumentApp.ElementType.PARAGRAPH) {
          const para = firstChild.asParagraph();
          try {
            para.setHeading(DocumentApp.ParagraphHeading.NORMAL);
            para.clear();
          } catch (e) {
            Logger.log('  Could not clear paragraph: ' + e.message);
          }
        }
        
        // Remove the element
        firstChild.removeFromParent();
        removalCount++;
        Logger.log('  -> Removed successfully (total removed: ' + removalCount + ')');
      } catch (e) {
        Logger.log('  -> Failed to remove: ' + e.message);
        break; // Stop if we can't remove
      }
    }
  }
  
  Logger.log('Removed ' + removalCount + ' leading elements');
  Logger.log('Remaining children: ' + body.getNumChildren());
  
  // BACKUP: Text replacement to catch any remaining instances
  // This runs on whatever is left in the document
  Logger.log('Applying text replacement as backup');
  try {
    body.replaceText('Building Summary', '');
  } catch (e) {
    Logger.log('Text replacement failed: ' + e.message);
  }
  
  // Show what's left at the start of the document
  if (body.getNumChildren() > 0) {
    const firstRemaining = body.getChild(0);
    if (firstRemaining.getType() === DocumentApp.ElementType.PARAGRAPH) {
      const text = firstRemaining.asParagraph().getText().trim();
      Logger.log('First remaining element text: "' + text.substring(0, 100) + '"');
    } else {
      Logger.log('First remaining element type: ' + firstRemaining.getType());
    }
  }
  
  Logger.log('=== HEADING REMOVAL COMPLETE ===');
}

/**********************
 * DOCUMENT CLEANUP
 **********************/

/**
 * Cleans up the document to ensure single-page output by removing:
 * - Leading empty paragraphs (to prevent blank first page)
 * - Empty paragraphs throughout
 * - Page breaks
 * - Excessive spacing
 * - Trailing blank content
 * @param {GoogleAppsScript.Document.Body} body The document body.
 */
function cleanupDocumentForSinglePage_(body) {
  const numChildren = body.getNumChildren();
  const elementsToRemove = [];
  
  // STEP 1: Remove leading empty content and standalone titles to prevent blank first page
  // Keep removing leading empty paragraphs and standalone titles until we hit actual content
  while (body.getNumChildren() > 0) {
    const firstChild = body.getChild(0);
    const elementType = firstChild.getType();
    
    let shouldRemove = false;
    
    if (elementType === DocumentApp.ElementType.PAGE_BREAK) {
      shouldRemove = true;
    } else if (elementType === DocumentApp.ElementType.PARAGRAPH) {
      const paragraph = firstChild.asParagraph();
      const text = paragraph.getText().trim();
      const hasContent = paragraph.getNumChildren() > 0;
      
      // Check if paragraph has any meaningful content (images, tables, etc.)
      const hasRealContent = hasContent ? hasRealContent_(paragraph) : false;
      
      // Remove if:
      // 1. Empty or only placeholder-like text, and no real content
      // 2. Just "Building Summary" or similar standalone title (causes blank first page)
      if ((text === '' || text.match(/^[{{\(\)}\s]*$/)) && !hasRealContent) {
        shouldRemove = true;
      } else if (text.match(/^Building Summary\s*$/i) && !hasRealContent) {
        // Remove standalone "Building Summary" title that creates blank first page
        shouldRemove = true;
      } else if (text.length < 50 && !hasRealContent) {
        // Check if this is a standalone title followed by page break
        // Look ahead to see if next element is page break or if content is far away
        if (body.getNumChildren() > 1) {
          const nextChild = body.getChild(1);
          if (nextChild.getType() === DocumentApp.ElementType.PAGE_BREAK) {
            // This title is followed by page break, remove it
            shouldRemove = true;
          }
        }
      }
    }
    
    if (shouldRemove) {
      if (!safeRemoveElement_(firstChild, 'Could not remove leading element')) {
        break; // If removal fails, break to avoid infinite loop
      }
    } else {
      // Found non-empty content, stop removing leading elements
      break;
    }
  }
  
  // STEP 2: Remove any remaining page breaks (especially those after removed titles)
  // Also check for title + page break combinations that create blank pages
  const remainingChildren = body.getNumChildren();
  for (let i = 0; i < remainingChildren; i++) {
    const element = body.getChild(i);
    const elementType = element.getType();
    
    // Remove page breaks immediately
    if (elementType === DocumentApp.ElementType.PAGE_BREAK) {
      elementsToRemove.push(element);
      continue;
    }
    
    // Check for standalone titles followed by page breaks
    if (elementType === DocumentApp.ElementType.PARAGRAPH && i < remainingChildren - 1) {
      const paragraph = element.asParagraph();
      const text = paragraph.getText().trim();
      const nextElement = body.getChild(i + 1);
      
      // If this is a short title-like text and next element is a page break, remove both
      if (text.match(/^Building Summary\s*$/i) && 
          nextElement.getType() === DocumentApp.ElementType.PAGE_BREAK) {
        elementsToRemove.push(element); // Remove the title
        elementsToRemove.push(nextElement); // Remove the page break
        i++; // Skip the next element since we're removing it
        continue;
      }
    }
    
    // Remove empty paragraphs (but keep paragraphs with meaningful content)
    if (elementType === DocumentApp.ElementType.PARAGRAPH) {
      const paragraph = element.asParagraph();
      const text = paragraph.getText().trim();
      
      // Check if paragraph has any meaningful content (images, tables, etc.)
      const hasRealContent = hasRealContent_(paragraph);
      
      // Remove if completely empty or only contains placeholder-like text, and no real content
      if ((text === '' || text.match(/^[{{\(\)}\s]*$/)) && !hasRealContent) {
        // Double-check: if it has no children or only empty text, remove it
        const numParaChildren = paragraph.getNumChildren();
        if (numParaChildren === 0 || (numParaChildren === 1 && text === '')) {
          elementsToRemove.push(element);
        }
      } else {
        // Reduce spacing on non-empty paragraphs to save space
        try {
          const spacingAfter = paragraph.getSpacingAfter();
          const spacingBefore = paragraph.getSpacingBefore();
          if (spacingAfter > MAX_PARAGRAPH_SPACING) {
            paragraph.setSpacingAfter(MAX_PARAGRAPH_SPACING);
          }
          if (spacingBefore > MAX_PARAGRAPH_SPACING) {
            paragraph.setSpacingBefore(MAX_PARAGRAPH_SPACING);
          }
        } catch (e) {
          // Ignore spacing errors
        }
      }
    }
  }
  
  // STEP 3: Remove identified elements (in reverse order to maintain indices)
  for (let i = elementsToRemove.length - 1; i >= 0; i--) {
    if (!safeRemoveElement_(elementsToRemove[i], 'Could not remove element during cleanup')) {
      // If removal fails, try to clear it instead
      try {
        if (elementsToRemove[i].getType() === DocumentApp.ElementType.PARAGRAPH) {
          elementsToRemove[i].asParagraph().clear();
        }
      } catch (e2) {
        // Ignore
      }
    }
  }
  
  // STEP 4: Remove trailing empty paragraphs
  while (body.getNumChildren() > 0) {
    const lastIndex = body.getNumChildren() - 1;
    const lastChild = body.getChild(lastIndex);
    if (lastChild.getType() === DocumentApp.ElementType.PARAGRAPH) {
      const lastPara = lastChild.asParagraph();
      const lastText = lastPara.getText().trim();
      const lastNumChildren = lastPara.getNumChildren();
      
      // Check if it has any real content
      const hasRealContent = hasRealContent_(lastPara);
      
      if (lastText === '' && lastNumChildren === 0 && !hasRealContent) {
        if (!safeRemoveElement_(lastPara, 'Could not remove trailing paragraph')) {
          break; // Stop if we can't remove anymore
        }
      } else {
        break; // Found non-empty content, stop
      }
    } else {
      break; // Not a paragraph, stop
    }
  }
}

/**********************
 * PAGE BREAK REMOVAL
 **********************/

/**
 * Removes any remaining page breaks at the start of the document.
 * Ensures content starts on page 1, not page 2.
 * @param {GoogleAppsScript.Document.Body} body The document body.
 */
function removeLeadingPageBreaks_(body) {
  while (body.getNumChildren() > 0) {
    const firstChild = body.getChild(0);
    if (firstChild.getType() === DocumentApp.ElementType.PAGE_BREAK) {
      if (!safeRemoveElement_(firstChild, 'Could not remove leading page break')) {
        break;
      }
    } else {
      break; // Found non-page-break content, stop
    }
  }
}

/**********************
 * MARGIN SETTING
 **********************/

/**
 * Sets document margins to minimize whitespace for single-page output.
 * @param {GoogleAppsScript.Document.Body} body The document body.
 */
function setDocumentMargins_(body) {
  try {
    body.setMarginTop(DOC_MARGIN_TOP);
    body.setMarginBottom(DOC_MARGIN_BOTTOM);
    body.setMarginLeft(DOC_MARGIN_LEFT);
    body.setMarginRight(DOC_MARGIN_RIGHT);
  } catch (e) {
    Logger.log('Could not set margins (will use template defaults): ' + e.message);
    // Continue without margin adjustment - template margins will be used
  }
}

