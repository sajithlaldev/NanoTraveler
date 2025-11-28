import { GoogleGenAI, Type } from "@google/genai";
import { Landmark, PlaceResult } from '../types';
import { TEXT_MODEL, IMAGE_MODEL, MAX_LANDMARKS } from '../constants';

const getClient = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Uses Gemini Flash (Text) to identify logical tourist stops.
 * We do NOT ask for coordinates here to avoid hallucinations. 
 * We get the names, then use Google Places API to find the real location.
 */
export const findLandmarks = async (source: PlaceResult, destination: PlaceResult): Promise<Landmark[]> => {
  const client = getClient();
  
  const prompt = `
    I am planning a road trip from ${source.name} (${source.address}) to ${destination.name} (${destination.address}).
    Identify exactly ${MAX_LANDMARKS} iconic, visually distinct tourist landmarks or famous cities that are logical stops along the driving route.
    
    Return a clean JSON array of objects.
  `;

  try {
    const response = await client.models.generateContent({
      model: TEXT_MODEL,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              location: { type: Type.STRING, description: "City, Country or nearby town" },
              description: { type: Type.STRING, description: "Visual description for image generation" }
            },
            required: ["name", "location", "description"]
          }
        }
      }
    });

    let jsonText = response.text;
    if (!jsonText) throw new Error("No data received from Gemini");
    
    jsonText = jsonText.replace(/```json/g, '').replace(/```/g, '').trim();

    return JSON.parse(jsonText) as Landmark[];

  } catch (error) {
    console.error("Error finding landmarks:", error);
    throw new Error("Failed to plan the route. Please try again.");
  }
};

/**
 * Uses Gemini Flash Image to generate a photo.
 */
export const generateTravelPhoto = async (
  userImageBase64: string,
  landmark: Landmark
): Promise<string> => {
  const client = getClient();

  const base64Data = userImageBase64.split(',')[1] || userImageBase64;
  const mimeType = userImageBase64.startsWith('data:image/png') ? 'image/png' : 'image/jpeg';

  const prompt = `
    Generate a high-quality, realistic travel photograph of the person in the provided image standing in front of the ${landmark.name} in ${landmark.location}.
    
    Requirements:
    - Preserve the facial features and likeness of the person in the input image.
    - The background must clearly and accurately depict the ${landmark.name}.
    - Lighting should be natural, golden hour or sunny day tourist photography style.
    - Full body or upper body shot, looking at camera.
    - High resolution, photorealistic.
  `;

  try {
    const response = await client.models.generateContent({
      model: IMAGE_MODEL,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType,
              data: base64Data
            }
          },
          {
            text: prompt
          }
        ]
      }
    });

    let imageUrl: string | null = null;
    
    if (response.candidates && response.candidates[0].content && response.candidates[0].content.parts) {
       for (const part of response.candidates[0].content.parts) {
         if (part.inlineData && part.inlineData.data) {
           imageUrl = `data:${part.inlineData.mimeType || 'image/png'};base64,${part.inlineData.data}`;
           break;
         }
       }
    }

    if (!imageUrl) {
      throw new Error(`Could not generate image for ${landmark.name}`);
    }

    return imageUrl;

  } catch (error) {
    console.error(`Error generating photo for ${landmark.name}:`, error);
    throw error;
  }
};