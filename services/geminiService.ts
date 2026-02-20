import { GoogleGenAI, Type } from "@google/genai";
import type { ShelfItem, HeatmapZone, Audit } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve((reader.result as string).split(',')[1]);
    reader.onerror = error => reject(error);
  });
};

const shelfAnalysisSchema = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      brand: {
        type: Type.STRING,
        description: "The name of the product brand. Use 'Other' for unrecognizable brands."
      },
      share: {
        type: Type.NUMBER,
        description: "The percentage of shelf space this brand occupies, from 0 to 100. Must be a number."
      },
      count: {
        type: Type.INTEGER,
        description: "The total count of visible items for this brand."
      },
      price: {
        type: Type.NUMBER,
        description: "The price of a single item, if a price tag is clearly visible for that product. If not visible, omit this field."
      }
    },
    required: ["brand", "share", "count"]
  }
};

const heatmapAnalysisSchema = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      row: {
        type: Type.INTEGER,
        description: "The row index of the grid cell (0-9)."
      },
      col: {
        type: Type.INTEGER,
        description: "The column index of the grid cell (0-9)."
      },
      score: {
        type: Type.INTEGER,
        description: "The attention score for this cell, from 1 (low) to 10 (high)."
      }
    },
    required: ["row", "col", "score"]
  }
};

const recommendationsSchema = {
  type: Type.ARRAY,
  items: {
    type: Type.STRING,
    description: "An actionable recommendation string."
  }
};


export const analyzeShelf = async (base64Image: string, mimeType: string): Promise<ShelfItem[]> => {
  const prompt = `You are an expert retail analyst specializing in visual shelf-space measurement. Your task is to calculate the share of shelf, count of items, and price for various brands from an image. Analyze the provided image of a store shelf. For each distinct product brand, identify: 1. The total count of visible items. 2. Its estimated percentage of the total visible shelf space occupied by all snacking products. 3. The price for a single item, if a price tag is clearly visible for that product. Provide your analysis in the specified JSON format. Ensure the percentages for all brands add up to 100.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          { inlineData: { data: base64Image, mimeType } },
          { text: prompt }
        ]
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: shelfAnalysisSchema,
        thinkingConfig: { thinkingBudget: 0 }, // Performance enhancement
      }
    });

    const jsonString = response.text;
    const result = JSON.parse(jsonString);

    if (Array.isArray(result)) {
        // Simple validation
        return result.filter(item => typeof item.brand === 'string' && typeof item.share === 'number' && typeof item.count === 'number');
    }
    throw new Error("Invalid response format from API.");

  } catch (error) {
    console.error("Error analyzing shelf:", error);
    throw new Error("Failed to analyze shelf image. Please try again.");
  }
};

export const getRecommendations = async (base64Image: string, mimeType: string, analysis: ShelfItem[]): Promise<string[]> => {
  const analysisJsonString = JSON.stringify(analysis, null, 2);

  const prompt = `You are a world-class retail execution expert for MARS Snacking. I will provide you with a JSON object containing the results of a shelf analysis and the original shelf image.

Your task is to provide actionable recommendations for the MARS Snacking portfolio ONLY.
The core MARS brands to focus on are: M&M's, Snickers, Twix, Skittles, Orbit, Extra, Milky Way.

**IMPORTANT**: Only generate recommendations for MARS brands that are explicitly present in the provided analysis data below. Do not invent data for brands not listed.

Here is the analysis data:
${analysisJsonString}

Analyze both the provided data and the image to generate recommendations based the following rules. For each recommendation, you MUST specify the brand it applies to in the format "Brand Name: Recommendation Text."

Here are the rules for your recommendations:
1.  **Low Share of Shelf:** For any core MARS brand listed in the data, if its share of shelf is below 15%, generate the recommendation: "[Brand Name]: Share of shelf is critically low. Increase facings by 2 SKUs."
2.  **Pricing Disparity:** Identify key competitors from the data (e.g., Reese's, Hershey's, Kit Kat). Calculate their average price. For any core MARS brand, if its price is more than 10% higher than the competitor average, generate the recommendation: "[Brand Name]: Price is high compared to competitors. Review pricing and apply temporary markdown."
3.  **Competitor Promotion:** Look at the image for signs of promotions on competitor products (e.g., Hershey's, Cadbury, Nestle, Haribo). If a competitor has a visible promotion and MARS brands do not, identify the specific competitor brand with the promotion. Generate the recommendation in the format: "Portfolio: [Competitor Brand Name] has an active promotion. Trigger in-store promo / display support for MARS brands."
4.  **Out of Stock (OOS):** Look closely at the image for noticeable empty spaces or gaps where a core MARS brand should be stocked. If you identify an out-of-stock situation, generate the recommendation: "[Brand Name]: Potential out-of-stock detected. Replenish from backroom stock immediately."

Based on your analysis of the data and the image, return a JSON array of strings containing ONLY the recommendations that apply. The recommendations MUST follow the specified format. If no conditions are met, return an empty array.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          { inlineData: { data: base64Image, mimeType } },
          { text: prompt }
        ]
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: recommendationsSchema,
        thinkingConfig: { thinkingBudget: 0 },
      }
    });

    const jsonString = response.text;
    const result = JSON.parse(jsonString);

    if (Array.isArray(result) && result.every(item => typeof item === 'string')) {
        return result;
    }
    console.warn("Recommendations response was not a string array, returning empty.", result);
    return []; // Return empty array on unexpected format

  } catch (error) {
    console.error("Error getting recommendations:", error);
    throw new Error("Failed to generate AI recommendations. Please try again.");
  }
};


export const analyzeShelfAttention = async (base64Image: string, mimeType: string): Promise<HeatmapZone[]> => {
  const prompt = `You are a computer vision expert specializing in retail visual merchandising and saliency analysis. Your task is to analyze the provided shelf image to identify which areas are most likely to attract a shopper's attention.
Conceptually divide the image into a 10x10 grid (10 rows, 10 columns). For each of the 100 grid cells, provide an "attention score" from 1 (very low attention) to 10 (very high attention).
Base your score on factors like:
- Color contrast and brightness
- Presence of prominent branding or logos
- Clarity and visibility of products
- Uniqueness of packaging
- Eye-level placement (central rows typically score higher)
- Clutter or empty spaces (which usually score lower)
Return your analysis as a JSON array of objects, where each object represents a grid cell and contains its 'row' (0-9), 'col' (0-9), and 'score' (1-10).`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          { inlineData: { data: base64Image, mimeType } },
          { text: prompt }
        ]
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: heatmapAnalysisSchema,
        thinkingConfig: { thinkingBudget: 0 }, // Performance enhancement
      }
    });

    const jsonString = response.text;
    const result = JSON.parse(jsonString);
     if (Array.isArray(result)) {
        return result.filter(item => typeof item.row === 'number' && typeof item.col === 'number' && typeof item.score === 'number');
    }
    throw new Error("Invalid response format from API for heatmap analysis.");

  } catch (error) {
    console.error("Error analyzing shelf attention:", error);
    throw new Error("Failed to generate attention heatmap. Please try again.");
  }
};


export const reverseGeocode = async (latitude: number, longitude: number): Promise<string> => {
  const prompt = `Return a concise location name for GPS coordinates Latitude: ${latitude}, Longitude: ${longitude}. The name should be the business/store name if available, otherwise a short street address. Do not include conversational text or explanations. For example: "Axiata Tower, KL Sentral" or "Mid Valley Megamall".`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });
    return response.text.trim();
  } catch (error) {
    console.error("Error with reverse geocoding:", error);
    return "Location name not available";
  }
};

/**
 * Transforms an Audit object into an array of flat objects suitable for a Google Sheet row.
 * Each brand in the audit analysis becomes a separate item in the array.
 */
const transformAuditForSheet = (audit: Audit) => {
  const { id, timestamp, location, analysis } = audit;

  if (!analysis || analysis.length === 0) {
    return [{
      auditId: id,
      timestamp: new Date(timestamp).toISOString(),
      locationName: location?.name || 'N/A',
      latitude: location?.latitude || '',
      longitude: location?.longitude || '',
      locationAccuracy: location?.accuracy || '',
      brand: 'N/A',
      count: 0,
      price: '',
      share: 0,
    }];
  }

  return analysis.map(item => ({
    auditId: id,
    timestamp: new Date(timestamp).toISOString(),
    locationName: location?.name || 'N/A',
    latitude: location?.latitude || '',
    longitude: location?.longitude || '',
    locationAccuracy: location?.accuracy || '',
    brand: item.brand,
    count: item.count,
    price: item.price ?? '',
    share: item.share,
  }));
};


/**
 * Sends audit data to a Google Apps Script endpoint to be saved in a Google Sheet.
 * @param {Audit} audit The audit data to save.
 * @throws {Error} If the Apps Script URL is not configured or if the network request fails.
 */
export const saveAuditToSheet = async (audit: Audit): Promise<void> => {
  // This is the Google Apps Script "Web App URL" that receives the audit data.
  const appsScriptUrl = 'https://script.google.com/macros/s/AKfycbyIH8dLZ2nNlyoULjDa_ilFbTpSJaxI0zwo7njEX7mVMqEGtUHi5SjUde0urxvCT8Qo/exec';

  const payload = transformAuditForSheet(audit);

  try {
    const response = await fetch(appsScriptUrl, {
      method: 'POST',
      // 'no-cors' mode is not ideal, but often necessary for simple Apps Script web apps
      // unless you handle CORS preflight requests in your script. The provided script does not.
      // This means we won't be able to read the response body directly, but the request will go through.
      mode: 'no-cors', 
      headers: {
        'Content-Type': 'text/plain;charset=utf-8', // Send as plain text to avoid CORS preflight
      },
      body: JSON.stringify({ action: 'addAuditData', data: payload }),
    });

    // In 'no-cors' mode, we cannot inspect the response. We have to optimistically assume it succeeded.
    // A non-2xx response will still throw a network error which will be caught below.
    console.log('Successfully sent audit data to Google Sheet endpoint.');

  } catch (error) {
    console.error('Error sending data to Google Sheet:', error);
    throw new Error('Could not connect to the Google Sheet tracker. Please check your network connection or the script configuration.');
  }
};