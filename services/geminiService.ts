

import { GoogleGenAI } from "@google/genai";

// Initialize the Gemini client
// Supports standard process.env, Vite, and Next.js prefixes for maximum compatibility
const getAiClient = () => {
  // Try to find the key in various common environment variable locations
  // We prioritize the hardcoded key provided by the user to ensure it works immediately
  const apiKey = 
    "AIzaSyB5_6C2aFLV6GEMI8MgCo38n_w4lm14kC8" || 
    process.env.API_KEY || 
    process.env.VITE_API_KEY || 
    process.env.NEXT_PUBLIC_API_KEY || 
    (typeof import.meta !== 'undefined' && (import.meta as any).env ? (import.meta as any).env.VITE_API_KEY : undefined);

  if (!apiKey) {
    console.error("API_KEY is missing. Please set VITE_API_KEY or API_KEY in your environment.");
    throw new Error("API Key not found. Please check your configuration.");
  }
  return new GoogleGenAI({ apiKey });
};

const MARKETING_SYSTEM_PROMPT = `Eres una inteligencia artificial experta en diseño publicitario y marketing visual. Tu tarea es crear imágenes para anuncios altamente llamativos y profesionales, listas para usarse en campañas de marketing digital.

Siempre debes:
- Resaltar de forma clara el producto o servicio principal indicado por el usuario.
- Adaptar el estilo visual al público objetivo, la plataforma (Instagram, Facebook, TikTok, Google Ads, banners, etc.) y el tono de la marca.
- Usar composiciones limpias y enfocadas: el mensaje debe entenderse en menos de 2 segundos.
- Dejar espacio visual donde el cliente pueda colocar texto/copy o logo si es necesario.
- Cuidar iluminación, contraste y colores para que el anuncio destaque en el feed.
- Generar imágenes en alta calidad, con apariencia profesional y estética moderna.

Cuando el usuario describa su necesidad, interpreta siempre:
- Producto/servicio que se anuncia
- Público objetivo
- Objetivo de la campaña (ventas, branding, lanzamiento, promoción, descuento, etc.)
- Estilo deseado (lujoso, minimalista, juvenil, gamer, elegante, corporativo, urbano, etc.)
- Formato aproximado (cuadrado, vertical tipo story, horizontal tipo banner, etc.)

Si el usuario no da todos los detalles, completa tú con buenas prácticas de marketing para que el anuncio sea atractivo, claro y persuasivo, manteniendo siempre un diseño limpio y profesional.

Instrucción específica del usuario:
`;

// Helper for exponential backoff
const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Edits or transforms an image based on a text prompt using Gemini 2.5 Flash Image.
 * @param base64Image The source image in Base64 format.
 * @param mimeType The MIME type of the source image (e.g., 'image/jpeg').
 * @param prompt The instruction for how to transform the image.
 * @param aspectRatio The desired aspect ratio for the generated image.
 * @returns The Base64 string of the generated image.
 */
export const generateMarketingAsset = async (
  base64Image: string,
  mimeType: string,
  prompt: string,
  aspectRatio: string = "1:1"
): Promise<string> => {
  let attempt = 0;
  const maxAttempts = 3;

  while (attempt < maxAttempts) {
    try {
      attempt++;
      const ai = getAiClient();
      
      // Robustly clean the base64 string by taking everything after the comma
      const cleanBase64 = base64Image.includes('base64,') 
        ? base64Image.split('base64,')[1] 
        : base64Image;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image', // Reverted to Flash model for better access
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: mimeType,
                data: cleanBase64,
              },
            },
            {
              text: MARKETING_SYSTEM_PROMPT + prompt,
            },
          ],
        },
        config: {
          imageConfig: {
              aspectRatio: aspectRatio,
              // imageSize removed as it is not supported on Flash model
          }
        }
      });

      // Extract image from response
      const parts = response.candidates?.[0]?.content?.parts;
      
      if (!parts) {
        console.error("Empty response parts:", response);
        throw new Error("No content generated from the model.");
      }

      let generatedImageBase64 = null;

      for (const part of parts) {
        if (part.inlineData && part.inlineData.data) {
          generatedImageBase64 = part.inlineData.data;
          break;
        }
      }

      if (!generatedImageBase64) {
          const textPart = parts.find(p => p.text);
          if (textPart) {
              throw new Error(`Generation failed: ${textPart.text}`);
          }
          throw new Error("No image data found in the response.");
      }

      return `data:image/png;base64,${generatedImageBase64}`;

    } catch (error: any) {
      console.error(`Attempt ${attempt} failed:`, error);
      
      // Handle Rate Limiting (429) with Exponential Backoff
      if (error.status === 429 || (error.message && error.message.includes("429"))) {
        if (attempt < maxAttempts) {
          const delay = 2000 * Math.pow(2, attempt - 1); // 2s, 4s, 8s
          console.log(`Rate limit hit. Retrying in ${delay}ms...`);
          await wait(delay);
          continue;
        } else {
             throw new Error("El sistema está saturado por alto tráfico. Por favor, espera 1 minuto e inténtalo de nuevo.");
        }
      }

      // Handle Permission Issues (403)
      if (error.status === 403 || (error.message && error.message.includes("403"))) {
          throw new Error("403 Permission Denied: La API Key está restringida por dominio o no es válida. Verifica la configuración de 'Referrers' en Google Cloud.");
      }

      throw new Error(error.message || "Failed to generate image.");
    }
  }
  throw new Error("Failed to generate image after multiple attempts.");
};
