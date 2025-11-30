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
  // Explicitly requests IMAGE generation (not text description)
  const prompt = `Generate an image of a professional architectural visualization of a modular building.

IMPORTANT: You must generate an IMAGE, not a text description. Return the image as base64-encoded image data.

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
6. CONTEXT: Include ground line/foundation, clean light sky background
7. STYLE: Professional corporate rendering, photorealistic but clean
8. COMPOSITION: Center the building in frame, leave space around edges

TECHNICAL SPECIFICATIONS:
- Output dimensions: ${GEMINI_IMAGE_WIDTH}x${GEMINI_IMAGE_HEIGHT} pixels
- Format: High-quality PNG image (not text)
- Resolution: Print-ready quality (300 DPI equivalent)
- Color space: sRGB for screen/PDF display

QUALITY STANDARDS:
- Sharp, crisp edges on modules
- Consistent lighting across all elements
- Professional corporate aesthetic suitable for business reports
- No text overlays except module type letters
- Clean, minimalist design

OUTPUT: Generate and return a single high-quality PNG image suitable for professional PDF documentation.`;

  Logger.log('Prompt length: ' + prompt.length + ' characters');
  return prompt;
}

/**********************
 * API INTEGRATION
 **********************/

/**
 * Calls the Gemini API to generate an image based on the provided prompt.
 * Uses gemini-2.5-flash-image model which supports native image generation.
 * Implements retry logic, timeout handling, and error recovery.
 * 
 * API Endpoint: POST https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent
 * 
 * @param {string} prompt - Detailed text prompt for image generation
 * @param {string} apiKey - Gemini API key for authentication
 * 
 * @returns {GoogleAppsScript.Base.Blob|null} Generated image as PNG blob, or null on failure
 */
function callGeminiApi_(prompt, apiKey) {
  Logger.log('Calling Gemini API...');
  
  const url = GEMINI_API_ENDPOINT + GEMINI_MODEL_NAME + ':generateContent?key=' + apiKey;
  
  // Construct API request payload for image generation
  // Note: gemini-2.5-flash-image supports native image generation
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
      "maxOutputTokens": 32768      // Higher limit for image generation models
      // Note: Removed responseMimeType to allow image output from gemini-2.5-flash-image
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
 * For gemini-2.5-flash-image, the model returns image data directly in the response.
 * 
 * @param {string} responseText - JSON response from Gemini API
 * @returns {GoogleAppsScript.Base.Blob|null} Image blob or null
 */
function processGeminiResponse_(responseText) {
  Logger.log('Processing Gemini API response...');
  
  try {
    const response = JSON.parse(responseText);
    
    // Log full response structure for debugging (first 1000 chars)
    Logger.log('Response structure: ' + JSON.stringify(response).substring(0, 1000));
    
    // Extract generated content
    if (response.candidates && response.candidates.length > 0) {
      const candidate = response.candidates[0];
      const content = candidate.content;
      
      if (content && content.parts && content.parts.length > 0) {
        // Check all parts for image data
        for (let i = 0; i < content.parts.length; i++) {
          const part = content.parts[i];
          
          // Check if response contains image data (base64 encoded)
          if (part.inlineData && part.inlineData.data) {
            // Base64 encoded image from gemini-2.5-flash-image
            Logger.log('✅ Found inline image data in part ' + i);
            Logger.log('MIME type: ' + (part.inlineData.mimeType || 'image/png'));
            Logger.log('Data length: ' + part.inlineData.data.length + ' characters (base64)');
            
            const imageData = Utilities.base64Decode(part.inlineData.data);
            const mimeType = part.inlineData.mimeType || 'image/png';
            const blob = Utilities.newBlob(imageData, mimeType, 'gemini-building.png');
            
            Logger.log('Image blob created: ' + blob.getBytes().length + ' bytes');
            return blob;
          }
        }
        
        // If no image found, check for text (fallback scenario)
        const firstPart = content.parts[0];
        if (firstPart.text) {
          const textPrompt = firstPart.text.trim();
          Logger.log('⚠️ Gemini returned text instead of image (' + textPrompt.length + ' chars)');
          Logger.log('Text content preview: ' + textPrompt.substring(0, 200));
          
          // For gemini-2.5-flash-image, this shouldn't happen, but handle gracefully
          Logger.log('WARNING: Model "' + GEMINI_MODEL_NAME + '" should return images directly.');
          Logger.log('This may indicate:');
          Logger.log('  1. API request format issue');
          Logger.log('  2. Model configuration problem');
          Logger.log('  3. Prompt not requesting image generation');
          
          // If Imagen is enabled, use the text as fallback
          if (USE_IMAGEN_FOR_IMAGES) {
            Logger.log('Attempting fallback image generation with Imagen 3...');
            return generateImageWithImagen_(textPrompt);
          } else {
            Logger.log('Imagen is disabled. Returning null - will fallback to standard Slides rendering');
            return null;
          }
        }
      } else {
        Logger.log('WARNING: Response has no content parts');
      }
    } else {
      Logger.log('WARNING: Response has no candidates');
      // Check for error in response
      if (response.error) {
        Logger.log('API Error: ' + JSON.stringify(response.error));
      }
    }
    
    Logger.log('❌ No valid image data found in response');
    Logger.log('Full response (first 2000 chars): ' + responseText.substring(0, 2000));
    return null;
    
  } catch (e) {
    Logger.log('❌ Error parsing Gemini response: ' + e.message);
    Logger.log('Stack trace: ' + e.stack);
    Logger.log('Response text (first 500 chars): ' + responseText.substring(0, 500));
    return null;
  }
}

/**
 * Generates an image using Google's Imagen 3 API.
 * This uses the Vertex AI endpoint which requires a Google Cloud project.
 * 
 * Note: This requires:
 * 1. Google Cloud project with billing enabled
 * 2. Vertex AI API enabled
 * 3. OAuth authentication (not API key)
 * 
 * For simpler implementation, we'll use a direct REST approach.
 * 
 * @param {string} prompt - Detailed text prompt for image generation
 * @returns {GoogleAppsScript.Base.Blob|null} Generated image blob or null
 */
function generateImageWithImagen_(prompt) {
  Logger.log('Generating image with Imagen 3...');
  Logger.log('Prompt length: ' + prompt.length + ' characters');
  
  try {
    // Note: Imagen 3 typically requires OAuth, not API key
    // For Apps Script, we use ScriptApp.getOAuthToken()
    const token = ScriptApp.getOAuthToken();
    
    // Get project ID from properties (user needs to set this)
    const properties = PropertiesService.getScriptProperties();
    const projectId = properties.getProperty('GOOGLE_CLOUD_PROJECT_ID');
    
    if (!projectId) {
      Logger.log('ERROR: GOOGLE_CLOUD_PROJECT_ID not set in Script Properties');
      Logger.log('Please set your Google Cloud Project ID to use Imagen');
      return null;
    }
    
    const location = 'us-central1';
    const url = `https://${location}-aiplatform.googleapis.com/v1/projects/${projectId}/locations/${location}/publishers/google/models/${IMAGEN_MODEL}:predict`;
    
    const payload = {
      "instances": [{
        "prompt": prompt
      }],
      "parameters": {
        "sampleCount": 1,
        "aspectRatio": "3:2",  // Landscape format
        "negativePrompt": "blurry, low quality, distorted, unrealistic",
        "seed": Math.floor(Math.random() * 1000000)
      }
    };
    
    const options = {
      "method": "post",
      "contentType": "application/json",
      "headers": {
        "Authorization": "Bearer " + token
      },
      "payload": JSON.stringify(payload),
      "muteHttpExceptions": true
    };
    
    Logger.log('Calling Imagen API...');
    const response = UrlFetchApp.fetch(url, options);
    const responseCode = response.getResponseCode();
    
    Logger.log('Imagen response code: ' + responseCode);
    
    if (responseCode === 200) {
      const result = JSON.parse(response.getContentText());
      
      // Extract base64 image from response
      if (result.predictions && result.predictions.length > 0) {
        const prediction = result.predictions[0];
        
        if (prediction.bytesBase64Encoded) {
          Logger.log('Successfully received image from Imagen');
          const imageData = Utilities.base64Decode(prediction.bytesBase64Encoded);
          return Utilities.newBlob(imageData, 'image/png', 'imagen-building.png');
        }
      }
    } else {
      Logger.log('Imagen API error: ' + response.getContentText());
    }
    
    return null;
    
  } catch (e) {
    Logger.log('Error generating image with Imagen: ' + e.message);
    Logger.log('Stack: ' + e.stack);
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
  Logger.log('=== TESTING GEMINI API CONNECTION ===');
  
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    Logger.log('ERROR: No API key configured');
    return false;
  }
  
  Logger.log('API key found: ' + apiKey.substring(0, 10) + '...' + apiKey.substring(apiKey.length - 4));
  Logger.log('Model name: ' + GEMINI_MODEL_NAME);
  Logger.log('API endpoint: ' + GEMINI_API_ENDPOINT);
  
  const testPrompt = 'Respond with "OK" if you can read this.';
  const url = GEMINI_API_ENDPOINT + GEMINI_MODEL_NAME + ':generateContent?key=' + apiKey;
  
  Logger.log('Full URL (without key): ' + GEMINI_API_ENDPOINT + GEMINI_MODEL_NAME + ':generateContent?key=***');
  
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
    Logger.log('Sending request to Gemini API...');
    const response = UrlFetchApp.fetch(url, options);
    const responseCode = response.getResponseCode();
    const responseText = response.getContentText();
    
    Logger.log('Response code: ' + responseCode);
    Logger.log('Response text (first 500 chars): ' + responseText.substring(0, 500));
    
    if (responseCode === 200) {
      Logger.log('✅ Connection test PASSED');
      return true;
    } else {
      Logger.log('❌ Connection test FAILED - Response code: ' + responseCode);
      Logger.log('Error details: ' + responseText);
      
      // Parse error message if JSON
      try {
        const errorJson = JSON.parse(responseText);
        if (errorJson.error) {
          Logger.log('Error message: ' + errorJson.error.message);
          Logger.log('Error code: ' + errorJson.error.code);
          Logger.log('Error status: ' + errorJson.error.status);
        }
      } catch (e) {
        Logger.log('Could not parse error response as JSON');
      }
      
      return false;
    }
  } catch (e) {
    Logger.log('❌ Connection test EXCEPTION: ' + e.message);
    Logger.log('Stack trace: ' + e.stack);
    return false;
  }
}
