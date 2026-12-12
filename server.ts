import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';
import {
  buildUssdMenuResponse,
  dispatchAfricasTalkingSms,
  getAfricasTalkingStatus,
} from './server/integrations/africasTalking.ts';
import {
  fetchLiveMarketPrices,
  getMarketPricesStatus,
} from './server/integrations/marketPrices.ts';
import { getMapProviderStatus } from './server/integrations/mapProvider.ts';
import {
  fetchLiveWeatherAdvisory,
  getWeatherStatus,
} from './server/integrations/weather.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_BYTES = 6 * 1024 * 1024; // 6 MB

// Simple in-memory rate limiter for AI diagnosis endpoint
const rateBucket = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_MAX = 20;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = rateBucket.get(ip);
  if (!entry || now > entry.resetAt) {
    rateBucket.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_LIMIT_MAX) {
    return false;
  }
  entry.count += 1;
  return true;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}



async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: false }));

  // Health & integration status
  app.get('/api/health', (_req: Request, res: Response) => {
    const geminiConfigured = Boolean(getGeminiClient());
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      geminiConfigured,
    });
  });

  app.get('/api/integrations/status', (_req: Request, res: Response) => {
    res.json({
      geminiVision: {
        name: 'Google Gemini Vision API',
        configured: Boolean(getGeminiClient()),
        mode: 'Server-side (@google/genai)',
        notes: getGeminiClient()
          ? 'Configured via server environment secret GEMINI_API_KEY.'
          : 'GEMINI_API_KEY is not configured in server environment.',
      },
      weather: getWeatherStatus(),
      africasTalking: getAfricasTalkingStatus(),
      marketPrices: getMarketPricesStatus(),
      mapbox: getMapProviderStatus(),
    });
  });

  // Real Gemini AI Leaf Disease Diagnosis Endpoint
  app.post('/api/diagnose', async (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (!checkRateLimit(clientIp)) {
      return res.status(429).json({
        error: 'Too many diagnosis requests from this device. Please wait a few minutes before scanning again.',
      });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error:
          'AI vision analysis is unavailable because GEMINI_API_KEY is not configured in the server environment. Please configure it in Settings > Secrets.',
      });
    }

    const { imageDataUrl, selectedCrop, language } = req.body as {
      imageDataUrl?: unknown;
      selectedCrop?: unknown;
      language?: unknown;
    };

    if (typeof imageDataUrl !== 'string' || !imageDataUrl.startsWith('data:')) {
      return res.status(400).json({ error: 'A valid base64 image data URL is required.' });
    }

    const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/.exec(imageDataUrl.trim());
    if (!match) {
      return res.status(400).json({ error: 'Invalid image encoding format.' });
    }

    const mimeType = match[1].toLowerCase();
    const base64Data = match[2];

    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      return res.status(400).json({
        error: 'Unsupported image format. Please upload a JPEG, PNG, or WebP photograph.',
      });
    }

    const decodedSize = Buffer.byteLength(base64Data, 'base64');
    if (decodedSize === 0 || decodedSize > MAX_IMAGE_BYTES) {
      return res.status(400).json({
        error: 'Image size must be greater than 0 bytes and under 6 MB.',
      });
    }

    const cropHint = typeof selectedCrop === 'string' && selectedCrop.trim() ? selectedCrop.trim().slice(0, 60) : 'Auto-detect';
    const targetLang =
      typeof language === 'string' && ['en', 'yo', 'ha', 'ig', 'pcm'].includes(language) ? language : 'en';

    const languageLabelMap: Record<string, string> = {
      en: 'English',
      yo: 'Yoruba',
      ha: 'Hausa',
      ig: 'Igbo',
      pcm: 'Nigerian Pidgin English',
    };

    const systemInstruction = `You are an expert agricultural plant-health pathologist assisting smallholder farmers in Nigeria and West Africa.
Carefully inspect the submitted image.
Priority crops include Cassava, Maize, Tomato, Pepper, Cocoa, Yam, Plantain, Banana, Cowpea, and Rice, though other plants may appear.

CRITICAL HONESTY RULES:
1. Do NOT assume every uploaded image shows a plant leaf or a disease.
2. If the image is NOT a plant, leaf, or crop (for example: a person, room, text, animal, vehicle, wall, food plate, or abstract pattern), OR if the image is too blurry, out-of-focus, extremely dark, overexposed, or lacks visible leaf detail to make a responsible visual assessment:
   - Set "isPlantOrLeaf" accordingly (false if not a plant/leaf).
   - Set "status" to "unable_to_determine".
   - Set "plantDetected" to "None detected" or "Unclear".
   - Set "condition" to "Unable to determine".
   - Set "confidence" to 0.
   - Set "severity" to "Undetermined".
   - Set "requiresExpertReview" to true.
   - Clearly explain the reason in "limitations" (e.g., "Uploaded image does not appear to contain a plant leaf", "Image is too blurry to inspect leaf lesions").
3. Never invent a disease name or fake confidence when visual evidence is missing.
4. When a plant leaf IS clearly visible:
   - Assess whether it appears healthy or shows signs of disease, pest damage, or nutrient stress.
   - Only state symptoms and possible causes that are genuinely supported by the visual features in the photograph.
   - Explain clearly that confidence is a model visual assessment, not a laboratory diagnosis.
   - Provide practical, safe management steps prioritizing cultural sanitation, resistant varieties, spacing, and consulting local agricultural extension officers.
   - For any chemical/pesticide mention, NEVER recommend unapproved chemicals; emphasize following local Nigerian/national agricultural regulations, reading product labels, wearing protective gear, and consulting a qualified extension officer.
5. Keep "localizedSummary" concise (2-3 plain sentences) written in ${languageLabelMap[targetLang] || 'English'}.`;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: base64Data,
              },
            },
            {
              text: `Analyze this crop image. Farmer-selected crop hint: "${cropHint}". Provide a structured plant health assessment in JSON.`,
            },
          ],
        },
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              isPlantOrLeaf: {
                type: Type.BOOLEAN,
                description: 'True only if the image clearly contains a plant, leaf, stem, or crop.',
              },
              status: {
                type: Type.STRING,
                description: 'Either "determined" or "unable_to_determine".',
              },
              plantDetected: {
                type: Type.STRING,
                description: 'Detected plant or crop species, or "None detected" / "Unclear".',
              },
              condition: {
                type: Type.STRING,
                description: 'Visible condition, e.g. "Healthy foliage", "Possible early blight", or "Unable to determine".',
              },
              confidence: {
                type: Type.NUMBER,
                description: 'Visual assessment score between 0 and 1 (0 if unable to determine).',
              },
              imageQuality: {
                type: Type.STRING,
                description: 'One of "Good", "Fair", or "Poor".',
              },
              severity: {
                type: Type.STRING,
                description: 'One of "Healthy", "Low", "Moderate", "High", "Critical", or "Undetermined".',
              },
              symptoms: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'List of directly observed visual symptoms on the leaf.',
              },
              possibleCauses: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Possible biological or environmental causes consistent with the visual evidence.',
              },
              recommendedActions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Practical, safe next steps and cultural management actions.',
              },
              preventionTips: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Preventive farm hygiene and crop rotation tips.',
              },
              requiresExpertReview: {
                type: Type.BOOLEAN,
                description: 'Whether an agricultural extension officer review is recommended.',
              },
              limitations: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Specific visual limitations, lighting/focus issues, or diagnostic caveats.',
              },
              localizedSummary: {
                type: Type.STRING,
                description: 'Plain-language summary for the farmer in the requested language.',
              },
            },
            required: [
              'isPlantOrLeaf',
              'status',
              'plantDetected',
              'condition',
              'confidence',
              'imageQuality',
              'severity',
              'symptoms',
              'possibleCauses',
              'recommendedActions',
              'preventionTips',
              'requiresExpertReview',
              'limitations',
              'localizedSummary',
            ],
          },
        },
      });

      const rawText = response.text?.trim();
      if (!rawText) {
        return res.status(502).json({ error: 'The AI vision model returned an empty response.' });
      }

      const parsed = JSON.parse(rawText);

      // Normalize severity against allowed enum
      const allowedSeverities = new Set(['Healthy', 'Low', 'Moderate', 'High', 'Critical', 'Undetermined']);
      const safeSeverity = allowedSeverities.has(parsed.severity) ? parsed.severity : 'Undetermined';

      return res.json({
        ...parsed,
        severity: safeSeverity,
        confidence: typeof parsed.confidence === 'number' ? Math.max(0, Math.min(1, parsed.confidence)) : 0,
        disclaimer:
          'AgroPulse provides AI-assisted agricultural guidance. Its predictions are not a substitute for professional diagnosis from a qualified agricultural extension officer or plant-health specialist.',
        confidenceNote:
          'The confidence score reflects the AI model’s visual pattern assessment based solely on this photograph—not a scientifically or laboratory-validated probability of disease.',
        analyzedAt: new Date().toISOString(),
      });
    } catch (err) {
      console.error('Gemini diagnosis error:', err);
      const message = err instanceof Error ? err.message : 'Unknown upstream AI error';
      if (message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')) {
        return res.status(503).json({
          error: 'Gemini API authentication failed. Please check GEMINI_API_KEY in Settings > Secrets.',
        });
      }
      if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
        return res.status(429).json({
          error: 'AI quota limit reached temporarily. Please try again shortly.',
        });
      }
      return res.status(500).json({
        error: 'Unable to analyze the image right now. Please try again with a clear leaf photo.',
      });
    }
  });

  // Real Weather & Climate Advisory Endpoint (Modular Open-Meteo adapter)
  app.get('/api/weather', async (req: Request, res: Response) => {
    const lat = Number(req.query.lat);
    const lon = Number(req.query.lon);
    const locationName =
      typeof req.query.name === 'string' && req.query.name.trim()
        ? req.query.name.trim().slice(0, 80)
        : 'Selected Farm Location';

    if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      return res.status(400).json({ error: 'Valid latitude and longitude coordinates are required.' });
    }

    try {
      const result = await fetchLiveWeatherAdvisory(lat, lon, locationName);
      if (!result.ok) {
        return res.status(result.statusCode).json({
          error: result.error,
          openWeatherConfigured: result.openWeatherConfigured,
        });
      }
      return res.json(result.data);
    } catch (err) {
      console.error('Weather fetch error:', err);
      return res.status(503).json({
        error: 'Unable to reach live meteorological provider. Showing cached forecast if available on device.',
        openWeatherConfigured: Boolean(process.env.OPENWEATHER_API_KEY?.trim()),
      });
    }
  });

  // Modular Market Prices Endpoint (Returns honest unavailable state unless external API is configured)
  app.get('/api/market-prices', async (req: Request, res: Response) => {
    const crop = typeof req.query.crop === 'string' ? req.query.crop : undefined;
    const state = typeof req.query.state === 'string' ? req.query.state : undefined;
    const feed = await fetchLiveMarketPrices({ crop, state });
    return res.json(feed);
  });

  // Modular Africa's Talking USSD Webhook Callback
  app.post('/api/ussd/callback', (req: Request, res: Response) => {
    const responseText = buildUssdMenuResponse(req.body || {});
    res.type('text/plain').send(responseText);
  });

  // Modular Africa's Talking SMS Dispatch Endpoint
  app.post('/api/sms/send', async (req: Request, res: Response) => {
    const outcome = await dispatchAfricasTalkingSms({
      to: req.body?.to,
      message: req.body?.message,
    });
    return res.status(outcome.statusCode).json(outcome);
  });

  // Frontend serving (Vite dev middleware in dev, static dist in prod)
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AgroPulse server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start AgroPulse server:', err);
  process.exit(1);
});
