/*****************************************************************************
 * SLIDESBUILDER.GS - Building Visualization Image Generation
 * 
 * Purpose: Generates a visual representation of the building modules using
 * Google Slides and returns it as a PNG blob. This function does NOT manipulate
 * borders - only fills and text to avoid API errors.
 *****************************************************************************/

/**********************
 * SLIDES LAYOUT CONSTANTS
 * Redesigned for VERTICAL building stack (like real construction)
 **********************/
const SLIDES_MODULES_PER_FLOOR = 4;  // Modules per floor (horizontal)
const SLIDES_MODULE_WIDTH = 80;      // Width of each module (wider for better visibility)
const SLIDES_MODULE_HEIGHT = 45;     // Height of each module (taller, more building-like)
const SLIDES_MARGIN_LEFT = 80;       // Left margin in points
const SLIDES_MARGIN_TOP = 60;        // Top margin in points
const SLIDES_GAP_HORIZONTAL = 4;     // Small gap between modules on same floor
const SLIDES_STACK_GAP = 2;          // Minimal gap between floors (tight vertical stack)

/**********************
 * MODULE COLORS - Professional, Modern Corporate Palette
 **********************/
const MODULE_COLORS = {
  'A': '#4A90E2',  // Professional Blue (trust, stability)
  'B': '#7ED321',  // Fresh Green (growth, innovation)
  'C': '#F5A623',  // Warm Orange (energy, creativity)
  'D': '#BD10E0',  // Modern Purple (premium, sophistication)
  'E': '#50E3C2'   // Teal (modern, tech-forward)
};

/**********************
 * IMAGE GENERATION
 **********************/

/**
 * Generates a VERTICAL BUILDING STACK visualization using Google Slides API.
 * Design: Stacks modules vertically (bottom-to-top) like real building construction,
 * with 4 modules per floor, creating a modern, professional building representation.
 * @param {Array<Object>} modules Array of modules with type and quantity.
 * @returns {GoogleAppsScript.Base.Blob} PNG image blob of the stacked building.
 */
function createBuildingImageBlob_(modules) {
  // 1. Copy the Slides template
  const template = DriveApp.getFileById(SLIDES_TEMPLATE_ID);
  const copy = template.makeCopy('BuildingImage-' + new Date().toISOString());
  const presentationId = copy.getId();
  
  // Open the copied presentation
  const pres = SlidesApp.openById(presentationId);
  const slide = pres.getSlides()[0];
  
  // Remember slide ID for thumbnail later
  const slideObjectId = slide.getObjectId();
  
  // 2. Remove any existing elements on that slide
  const pageElements = slide.getPageElements();
  pageElements.forEach(el => el.remove());
  
  // 3. Calculate total floors needed and draw from BOTTOM to TOP (like real construction)
  let moduleIndex = 0;
  const totalModules = modules.reduce((sum, m) => sum + m.qty, 0);
  const totalFloors = Math.ceil(totalModules / SLIDES_MODULES_PER_FLOOR);
  
  // Start from BOTTOM and build UP
  modules.forEach(m => {
    for (let i = 0; i < m.qty; i++) {
      // Position in the grid
      const positionInFloor = moduleIndex % SLIDES_MODULES_PER_FLOOR;
      const floorNumber = Math.floor(moduleIndex / SLIDES_MODULES_PER_FLOOR);
      
      // Calculate position: X goes left-to-right, Y goes BOTTOM-to-TOP
      const left = SLIDES_MARGIN_LEFT + positionInFloor * (SLIDES_MODULE_WIDTH + SLIDES_GAP_HORIZONTAL);
      
      // Y position: Start from BOTTOM (higher Y value) and stack UP (lower Y value)
      // Bottom floor = highest Y, top floor = lowest Y
      const top = SLIDES_MARGIN_TOP + (totalFloors - 1 - floorNumber) * (SLIDES_MODULE_HEIGHT + SLIDES_STACK_GAP);
      
      // Insert rectangle shape (module)
      const shape = slide.insertShape(
        SlidesApp.ShapeType.RECTANGLE,
        left,
        top,
        SLIDES_MODULE_WIDTH,
        SLIDES_MODULE_HEIGHT
      );
      
      const fillColor = MODULE_COLORS[m.type] || '#999999';
      
      // Fill color - modern, solid colors
      shape.getFill().setSolidFill(fillColor);
      
      // Add module type label with better styling
      const textRange = shape.getText();
      textRange.setText(m.type);
      const textStyle = textRange.getTextStyle();
      textStyle
        .setForegroundColor('#FFFFFF')
        .setFontSize(18)  // Larger font for visibility
        .setBold(true)
        .setFontFamily('Arial');
      
      // Center the text
      const paragraphStyle = textRange.getParagraphStyle();
      paragraphStyle.setParagraphAlignment(SlidesApp.ParagraphAlignment.CENTER);
      
      moduleIndex++;
    }
  });
  
  // 4. Add a subtle ground line beneath the building for context
  const buildingWidth = Math.min(totalModules, SLIDES_MODULES_PER_FLOOR) * 
                        (SLIDES_MODULE_WIDTH + SLIDES_GAP_HORIZONTAL) - SLIDES_GAP_HORIZONTAL;
  const groundY = SLIDES_MARGIN_TOP + totalFloors * (SLIDES_MODULE_HEIGHT + SLIDES_STACK_GAP);
  
  const groundLine = slide.insertShape(
    SlidesApp.ShapeType.RECTANGLE,
    SLIDES_MARGIN_LEFT - 10,
    groundY,
    buildingWidth + 20,
    3
  );
  groundLine.getFill().setSolidFill('#333333');
  
  // 5. Save and close so the thumbnail is up-to-date
  pres.saveAndClose();
  
  // 6. Get a thumbnail image of the first slide using the advanced Slides API
  const thumbnail = Slides.Presentations.Pages.getThumbnail(
    presentationId,
    slideObjectId,
    {
      'thumbnailProperties.thumbnailSize': 'LARGE',
      'thumbnailProperties.mimeType': 'PNG'
    }
  );
  
  // 7. Download the thumbnail URL as a blob
  const response = UrlFetchApp.fetch(thumbnail.contentUrl);
  const blob = response.getBlob().setName('building.png');
  
  // 8. Clean up temp file
  DriveApp.getFileById(presentationId).setTrashed(true);
  
  return blob;
}

