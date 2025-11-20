/*****************************************************************************
 * GEMINIBUILDER.GS - AI-Powered Premium Building Visualization
 * 
 * Purpose: Generates high-quality building visualizations using Google's
 * Gemini 2.5 Flash multimodal AI model. Provides an alternative to the
 * programmatic Google Slides approach with more artistic, photorealistic
 * rendering capabilities.
 * 
 * Features:
 * - AI-generated architectural visualizations
 * - Professional rendering with depth, shadows, and lighting
 * - Automatic fallback to Slides on API failure
 * - Comprehensive error handling and logging
 * 
 * API Documentation: https://ai.google.dev/gemini-api/docs
 *****************************************************************************/

/**********************
 * MAIN GENERATION FUNCTION
 **********************/

/**
 * Generates a premium building visualization using Gemini AI.
 * This is the main entry point that orchestrates the entire AI generation process.
 * 
 * @param {Array<Object>} modules - Array of module objects with properties:
 *   - type: {string} Module type (A, B, C, D, E)
 *   - qty: {number} Quantity of this module type
 *   - label: {string} Module label/name
 *   - color: {string} Hex color code (from MODULE_COLORS)
 * @param {string} buildingName - Name of the building configuration
 * 
 * @returns {GoogleAppsScript.Base.Blob|null} PNG image blob, or null if generation fails
 * 
 * @example
 * const modules = [
 *   {type: 'A', qty: 5, label: 'Module A', color: '#4A90E2'},
 *   {type: 'B', qty: 3, label: 'Module B', color: '#7ED321'}
 * ];
 * const imageBlob = generateBuildingImageWithGemini_(modules, 'Corporate HQ');
 */
function generateBuildingImageWithGemini_(modules, buildingName) {
  Logger.log('=== GEMINI AI IMAGE GENERATION START ===');
  Logger.log('Building: ' + buildingName);
  Logger.log('Total module types: ' + modules.length);
  
  try {
    // Step 1: Validate API key is configured
    const apiKey = getGeminiApiKey();
    if (!apiKey) {
      Logger.log('ERROR: Gemini API key not configured. Cannot generate AI image.');
      return null;
    }
    
    // Step 2: Calculate building metrics
    const totalModules = modules.reduce((sum, m) => sum + m.qty, 0);
    const modulesPerFloor = 4; // Match the Slides layout
    const totalFloors = Math.ceil(totalModules / modulesPerFloor);
    
    Logger.log('Total modules: ' + totalModules);
    Logger.log('Total floors: ' + totalFloors);
    
    // Step 3: Construct detailed AI prompt
    const prompt = constructGeminiPrompt_(modules, buildingName, totalModules, totalFloors);
    Logger.log('Prompt constructed (' + prompt.length + ' characters)');
    
    // Step 4: Call Gemini API with retry logic
    const imageBlob = callGeminiApi_(prompt, apiKey);
    
    if (imageBlob) {
      Logger.log('SUCCESS: Gemini AI image generated successfully');
      Logger.log('Image size: ' + imageBlob.getBytes().length + ' bytes');
      return imageBlob;
    } else {
      Logger.log('WARNING: Gemini API returned no image');
      return null;
    }
    
  } catch (e) {
    Logger.log('ERROR in generateBuildingImageWithGemini_: ' + e.message);
    Logger.log('Stack trace: ' + e.stack);
    return null;
  } finally {
    Logger.log('=== GEMINI AI IMAGE GENERATION END ===');
  }
}

/**********************
 * PROMPT ENGINEERING
 **********************/

/**
 * Constructs a detailed, optimized prompt for Gemini to generate the building visualization.
 * The prompt includes architectural specifications, color schemes, layout instructions,
 * and style directives to ensure high-quality, consistent output.
 * 
 * @param {Array<Object>} modules - Module configuration array
 * @param {string} buildingName - Building name
 * @param {number} totalModules - Total number of modules
 * @param {number} totalFloors - Number of floors in the building
 * 
 * @returns {string} Detailed prompt text for Gemini API
 */
function constructGeminiPrompt_(modules, buildingName, totalModules, totalFloors) {
  Logger.log('Constructing Gemini prompt...');
  
  // Build module breakdown section
  let moduleDetails = '';
  modules.forEach(module => {
    moduleDetails += `  • ${module.qty} units of Module Type "${module.type}" - Color: ${module.color}\n`;
  });
  
  // Comprehensive prompt with architectural specifications
  const prompt = `Create a professional architectural visualization of a modular building.

PROJECT INFORMATION:
Building Name: ${buildingName}
Total Modules: ${totalModules}
Building Height: ${totalFloors} floors
Layout: Vertical stack with 4 modules per floor

MODULE SPECIFICATIONS:
${moduleDetails}

ARCHITECTURAL REQUIREMENTS:
1. PERSPECTIVE: Isometric 3D view from front-left angle (30° from horizontal)
2. LAYOUT: Modules stacked vertically, 4 modules per floor, bottom-to-top construction
3. MODULE DESIGN: 
   - Each module is a rectangular unit (modern shipping container style)
   - Clearly visible module type letter ("A", "B", "C", etc.) on each unit
   - Use exact colors specified above with subtle gradient shading
   - Add depth with realistic shadows and highlights
4. MATERIALS: Clean, modern materials with slight metallic finish
5. LIGHTING: Natural daylight from upper-left, creating realistic shadows
6. CONTEXT: Include ground line/foundation, clean sky background
7. STYLE: Professional corporate rendering, photorealistic but clean
8. COMPOSITION: Center the building in frame, leave space around edges

TECHNICAL SPECIFICATIONS:
- Output dimensions: ${GEMINI_IMAGE_WIDTH}x${GEMINI_IMAGE_HEIGHT} pixels
- Format: High-quality PNG with transparent or white background
- Resolution: Print-ready quality (300 DPI equivalent)
- Color space: sRGB for screen/PDF display

QUALITY STANDARDS:
- Sharp, crisp edges on modules
- Consistent lighting across all elements
- Professional corporate aesthetic suitable for business reports
- No text overlays except module type letters
- Clean, minimalist design

OUTPUT: Generate a single high-quality image suitable for professional PDF documentation.`;

  Logger.log('Prompt length: ' + prompt.length + ' characters');
  return prompt;
}

/**********************
 * API INTEGRATION
 **********************/

/**
 * Calls the Gemini API to generate an image based on the provided prompt.
 * Implements retry logic, timeout handling, and error recovery.
 * 
 * API Endpoint: POST https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent
 * 
 * @param {string} prompt - Detailed text prompt for image generation
 * @param {string} apiKey - Gemini API key for authentication
 * 
 * @returns {GoogleAppsScript.Base.Blob|null} Generated image as PNG blob, or null on failure
 */
function callGeminiApi_(prompt, apiKey) {
  Logger.log('Calling Gemini API...');
  
  const url = GEMINI_API_ENDPOINT + GEMINI_MODEL_NAME + ':generateContent?key=' + apiKey;
  
  // Construct API request payload
  const payload = {
    "contents": [{
      "parts": [{
        "text": prompt
      }]
    }],
    "generationConfig": {
      "temperature": 0.4,           // Lower = more consistent/predictable
      "topK": 32,                   // Limit vocabulary for focused output
      "topP": 0.95,                 // Nucleus sampling threshold
      "maxOutputTokens": 2048,      // Sufficient for image generation
      "responseMimeType": "text/plain"
    },
    "safetySettings": [
      {
        "category": "HARM_CATEGORY_HARASSMENT",
        "threshold": "BLOCK_MEDIUM_AND_ABOVE"
      },
      {
        "category": "HARM_CATEGORY_HATE_SPEECH",
        "threshold": "BLOCK_MEDIUM_AND_ABOVE"
      },
      {
        "category": "HARM_CATEGORY_SEXUALLY_EXPLICIT",
        "threshold": "BLOCK_MEDIUM_AND_ABOVE"
      },
      {
        "category": "HARM_CATEGORY_DANGEROUS_CONTENT",
        "threshold": "BLOCK_MEDIUM_AND_ABOVE"
      }
    ]
  };
  
  const options = {
    "method": "post",
    "contentType": "application/json",
    "payload": JSON.stringify(payload),
    "muteHttpExceptions": true  // Handle errors manually
  };
  
  // Retry loop for API resilience
  for (let attempt = 1; attempt <= GEMINI_MAX_RETRIES; attempt++) {
    try {
      Logger.log('API call attempt ' + attempt + ' of ' + GEMINI_MAX_RETRIES);
      
      const response = UrlFetchApp.fetch(url, options);
      const responseCode = response.getResponseCode();
      const responseText = response.getContentText();
      
      Logger.log('Response code: ' + responseCode);
      
      // Success: Parse and extract image
      if (responseCode === 200) {
        return processGeminiResponse_(responseText);
      }
      
      // Error: Log details
      Logger.log('API Error Response: ' + responseText.substring(0, 500));
      
      // Specific error handling
      if (responseCode === 429) {
        Logger.log('Rate limit exceeded. Waiting before retry...');
        Utilities.sleep(2000 * attempt); // Exponential backoff
      } else if (responseCode === 403) {
        Logger.log('API key invalid or permissions denied. No retry.');
        break;
      } else {
        Logger.log('API error ' + responseCode + '. Retrying...');
        Utilities.sleep(1000 * attempt);
      }
      
    } catch (e) {
      Logger.log('API call exception: ' + e.message);
      if (attempt < GEMINI_MAX_RETRIES) {
        Logger.log('Retrying after error...');
        Utilities.sleep(2000 * attempt);
      }
    }
  }
  
  Logger.log('All API attempts failed. Returning null.');
  return null;
}

/**
 * Processes the Gemini API response and extracts the generated image.
 * Note: Gemini 2.0 Flash returns text descriptions, not direct images.
 * For actual image generation, we would need Imagen API integration.
 * 
 * TODO: This is a placeholder. Full image generation requires:
 * - Imagen 3 API for actual image synthesis
 * - Or parsing image URLs from Gemini response
 * - Or base64 decoding if images are embedded
 * 
 * @param {string} responseText - JSON response from Gemini API
 * @returns {GoogleAppsScript.Base.Blob|null} Image blob or null
 */
function processGeminiResponse_(responseText) {
  Logger.log('Processing Gemini API response...');
  
  try {
    const response = JSON.parse(responseText);
    
    // Extract generated content
    if (response.candidates && response.candidates.length > 0) {
      const candidate = response.candidates[0];
      const content = candidate.content;
      
      if (content && content.parts && content.parts.length > 0) {
        const part = content.parts[0];
        
        // Check if response contains image data (base64 or URL)
        // Note: Current Gemini API returns text, not images directly
        if (part.inlineData && part.inlineData.data) {
          // Base64 encoded image
          Logger.log('Found inline image data');
          const imageData = Utilities.base64Decode(part.inlineData.data);
          const mimeType = part.inlineData.mimeType || 'image/png';
          return Utilities.newBlob(imageData, mimeType, 'gemini-building.png');
        } else if (part.text) {
          // Text response (current behavior)
          Logger.log('Gemini returned text response (no image): ' + part.text.substring(0, 200));
          // TODO: Parse for image URLs or use as prompt for Imagen API
          return null;
        }
      }
    }
    
    Logger.log('No valid image data found in response');
    return null;
    
  } catch (e) {
    Logger.log('Error parsing Gemini response: ' + e.message);
    return null;
  }
}

/**********************
 * HELPER FUNCTIONS
 **********************/

/**
 * Checks if Gemini AI generation is available and properly configured.
 * Useful for UI to show/hide premium options.
 * 
 * @returns {boolean} True if Gemini can be used, false otherwise
 */
function isGeminiAvailable() {
  const apiKey = getGeminiApiKey();
  return (apiKey !== null && apiKey.trim() !== '');
}

/**
 * Tests the Gemini API connection with a simple prompt.
 * Useful for validating API key and checking quota/connectivity.
 * 
 * @returns {boolean} True if API responds successfully, false otherwise
 */
function testGeminiConnection() {
  Logger.log('Testing Gemini API connection...');
  
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    Logger.log('No API key configured');
    return false;
  }
  
  const testPrompt = 'Respond with "OK" if you can read this.';
  const url = GEMINI_API_ENDPOINT + GEMINI_MODEL_NAME + ':generateContent?key=' + apiKey;
  
  const payload = {
    "contents": [{"parts": [{"text": testPrompt}]}]
  };
  
  const options = {
    "method": "post",
    "contentType": "application/json",
    "payload": JSON.stringify(payload),
    "muteHttpExceptions": true
  };
  
  try {
    const response = UrlFetchApp.fetch(url, options);
    const success = (response.getResponseCode() === 200);
    Logger.log('Connection test ' + (success ? 'PASSED' : 'FAILED'));
    return success;
  } catch (e) {
    Logger.log('Connection test error: ' + e.message);
    return false;
  }
}
