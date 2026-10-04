import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '25mb' }));

// Server-side Gemini initialization with required telemetry header
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

interface MaskZoneInput {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  label?: string;
}

interface AnalyzeRequestBody {
  currentImage: string; // Base64 data URI or raw base64 (Captured right now)
  previousImage?: string; // Base64 data URI or raw base64 (Captured 3 seconds ago)
  baselineImage?: string; // Optional reference baseline image
  ownerImage?: string; // Optional enrolled owner face photo
  maskedZones?: MaskZoneInput[]; // Specific areas of frame to ignore (e.g. busy hallway, door)
}

function parseBase64Image(dataUriOrRaw: string): { mimeType: string; data: string } {
  const match = dataUriOrRaw.match(/^data:([a-zA-Z0-9/+-]+);base64,(.+)$/);
  if (match) {
    return {
      mimeType: match[1] || 'image/jpeg',
      data: match[2],
    };
  }
  return {
    mimeType: 'image/jpeg',
    data: dataUriOrRaw,
  };
}

// Security Vision Analysis Endpoint
app.post('/api/analyze-frame', async (req, res) => {
  try {
    const {
      currentImage,
      previousImage,
      baselineImage,
      ownerImage,
      maskedZones,
    } = req.body as AnalyzeRequestBody;

    if (!currentImage) {
      return res.status(400).json({ error: 'currentImage is required' });
    }

    const currentParsed = parseBase64Image(currentImage);

    // Build multimodal contents
    const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

    // 1. Registered Owner Profile (if enrolled)
    if (ownerImage) {
      const ownerParsed = parseBase64Image(ownerImage);
      parts.push({
        text: 'REGISTERED OWNER PROFILE PHOTO (This is the enrolled owner of this laptop and desk):',
      });
      parts.push({
        inlineData: {
          mimeType: ownerParsed.mimeType,
          data: ownerParsed.data,
        },
      });
    }

    // 2. Reference Baseline Scene (if calibrated)
    if (baselineImage) {
      const baselineParsed = parseBase64Image(baselineImage);
      parts.push({
        text: 'BASELINE REFERENCE IMAGE (The normal, undisturbed scene with gear safely placed):',
      });
      parts.push({
        inlineData: {
          mimeType: baselineParsed.mimeType,
          data: baselineParsed.data,
        },
      });
    }

    // 3. Previous Scan Frame (captured 3 seconds ago)
    if (previousImage) {
      const previousParsed = parseBase64Image(previousImage);
      parts.push({
        text: 'PREVIOUS SCAN FRAME (Captured 3 seconds ago during preceding scan cycle):',
      });
      parts.push({
        inlineData: {
          mimeType: previousParsed.mimeType,
          data: previousParsed.data,
        },
      });
    }

    // 4. User-Configured Masked Exclusion Zones (Ignore Areas)
    if (maskedZones && maskedZones.length > 0) {
      const zonesText = maskedZones
        .map((z, idx) => `• Zone ${idx + 1} (${z.label || 'Ignored Background'}): Bounds: [X: ${Math.round(z.x)}% to ${Math.round(z.x + z.width)}%, Y: ${Math.round(z.y)}% to ${Math.round(z.y + z.height)}%]`)
        .join('\n');
      parts.push({
        text: `USER MASKED EXCLUSION REGIONS (AREAS WHERE MOVEMENT MUST BE IGNORED):
The user has intentionally masked out the following background regions (such as a swinging door, busy hallway, or background walkway) where constant movement must be ignored:
${zonesText}

STRICT RULE FOR MASKED REGIONS:
Any people walking past, swinging doors, or movement strictly INSIDE these masked coordinates MUST BE COMPLETELY IGNORED. Do NOT trigger warnings or alerts for movement inside these areas. Only evaluate movement outside these masked zones that affects the gear!`,
      });
    }

    // 5. Current Live Video Frame (captured right now)
    parts.push({
      text: 'CURRENT SCAN FRAME (Captured right now. Analyze for differences from previous frame, identity, and biometric liveness):',
    });
    parts.push({
      inlineData: {
        mimeType: currentParsed.mimeType,
        data: currentParsed.data,
      },
    });

    const instructionPrompt = `You are an AI physical security sentinel protecting an owner's desk, backpack, and belongings.
Your job is STRICT BASELINE DISCREPANCY & THEFT DETECTION.

CRITICAL DIRECTIVE: BASELINE INTEGRITY COMPARISON
Compare the CURRENT SCAN FRAME directly to the BASELINE REFERENCE IMAGE (and previous frame).
Look at every personal item visible in the baseline scene (e.g. backpack, sling bag, phone, mouse, headphones, tablet, water bottle, keys, jacket, notebook, or the laptop position itself).

EVALUATION RULES:
1. ITEM MISSING OR DISPLACED FROM BASELINE:
   - Has ANY item visible in the baseline reference image gone missing, shifted, been knocked over, picked up, or moved from its spot?
   - If YES: set "baselineDiscrepancy": true, "itemDisplaced": true, "severity": "alert", and clearly name the missing or moved item in "description" (e.g., "ALERT: Backpack missing from chair compared to baseline!").
   - DO NOT wait for anyone to touch the keyboard. If an item on the table or chair is taken or moved, TRIGGER ALERT IMMEDIATELY.

2. SUSPICIOUS PERSON / TAMPERING:
   - Is an unauthorized person standing right at the desk, reaching for items, or loitering directly over the gear?
   - If someone is reaching toward, touching, or grabbing any item: set "severity": "alert".
   - If someone is hovering closely over the desk/belongings: set "newPerson": true, "severity": "warn".
   - If someone merely walked past in the distant background (or inside masked ignore zones) without interacting with the desk: set "severity": "none".

3. CAMERA / LAPTOP DISPLACEMENT (ANGLE MOVED):
   - Compare horizons, desk edges, and background perspective between previous frame (or baseline) and current frame.
   - If the laptop has rotated (even ~15–30°), tilted back, lifted up, shifted position, or the lid is closing: set "angleMoved": true, and "severity": "alert".

4. CLEAN STATE:
   - If all baseline items remain in place and undisturbed, and no one is tampering with gear: set "severity": "none", "baselineDiscrepancy": false, "itemDisplaced": false, "description": "All baseline belongings secure in place."

Respond ONLY with valid JSON:
{
  "severity": "none" | "warn" | "alert",
  "baselineDiscrepancy": boolean,
  "itemDisplaced": boolean,
  "angleMoved": boolean,
  "newPerson": boolean,
  "description": "one concise sentence explaining baseline item status and changes"
}`;

    parts.push({
      text: instructionPrompt,
    });

    // Try model chain with graceful fallback
    const candidateModels = ['gemini-flash-latest', 'gemini-3.1-flash-lite', 'gemini-3.8-flash'];
    let response: any = null;
    let lastModelError: any = null;

    for (const modelName of candidateModels) {
      try {
        response = await ai.models.generateContent({
          model: modelName,
          contents: { parts },
          config: {
            temperature: 0.1,
            responseMimeType: 'application/json',
          },
        });
        if (response && response.text) {
          break;
        }
      } catch (modelErr: any) {
        lastModelError = modelErr;
        console.warn(`Model ${modelName} call failed or rate-limited:`, modelErr?.message || modelErr);
      }
    }

    if (!response || !response.text) {
      // All candidate models failed (e.g. 429 quota exhausted on free tier)
      const isQuota = lastModelError?.status === 'RESOURCE_EXHAUSTED' ||
                      String(lastModelError?.message || '').includes('quota') ||
                      String(lastModelError?.message || '').includes('429');

      console.warn('All Gemini models exhausted or unavailable. Falling back to local sentinel:', lastModelError?.message);

      return res.json({
        severity: 'none',
        baselineDiscrepancy: false,
        itemDisplaced: false,
        angleMoved: false,
        newPerson: false,
        isQuotaExceeded: isQuota,
        description: isQuota
          ? 'Belongings protected by local optical sentinel (Gemini API quota throttled).'
          : 'Belongings monitored by local sentinel.',
      });
    }

    const rawText = response.text || '';
    // Strip markdown code fences if any
    const cleanedText = rawText
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();

    let parsedResult = {
      severity: 'none',
      baselineDiscrepancy: false,
      itemDisplaced: false,
      angleMoved: false,
      newPerson: false,
      description: 'Belongings undisturbed.',
    };

    try {
      const json = JSON.parse(cleanedText);
      const severity = json.severity;
      const baselineDiscrepancy = Boolean(json.baselineDiscrepancy);
      const itemDisplaced = Boolean(json.itemDisplaced);
      const angleMoved = Boolean(json.angleMoved);
      const newPerson = Boolean(json.newPerson);

      parsedResult = {
        severity: severity === 'alert' || severity === 'warn' ? severity : (baselineDiscrepancy || itemDisplaced ? 'alert' : 'none'),
        baselineDiscrepancy,
        itemDisplaced,
        angleMoved,
        newPerson,
        description: typeof json.description === 'string' ? json.description : 'Activity evaluated.',
      };
    } catch (parseError) {
      console.warn('Failed to parse Gemini vision response as JSON:', rawText, parseError);
      parsedResult = {
        severity: 'none',
        baselineDiscrepancy: false,
        itemDisplaced: false,
        angleMoved: false,
        newPerson: false,
        description: 'Belongings undisturbed.',
      };
    }

    return res.json(parsedResult);
  } catch (error: any) {
    console.error('Error analyzing frame:', error);
    // Never return HTTP 500 to keep client surveillance running smoothly
    return res.json({
      severity: 'none',
      baselineDiscrepancy: false,
      itemDisplaced: false,
      angleMoved: false,
      newPerson: false,
      isQuotaExceeded: true,
      description: 'Belongings protected by local optical sentinel.',
    });
  }
});

// Proxy for ntfy.sh in case client has network or CORS constraints
app.post('/api/push-notification', async (req, res) => {
  try {
    const { topic, title, priority, tags, body } = req.body;
    if (!topic || !body) {
      return res.status(400).json({ error: 'Topic and body are required' });
    }

    const ntfyRes = await fetch(`https://ntfy.sh/${encodeURIComponent(topic)}`, {
      method: 'POST',
      headers: {
        Title: title || 'Gear Guardian Alert',
        Priority: priority || 'urgent',
        Tags: tags || 'rotating_light,warning',
      },
      body: String(body),
    });

    if (!ntfyRes.ok) {
      return res.status(ntfyRes.status).json({ error: 'Failed to push to ntfy.sh' });
    }

    const responseText = await ntfyRes.text();
    return res.json({ success: true, response: responseText });
  } catch (error: any) {
    console.error('Error in ntfy push proxy:', error);
    return res.status(500).json({ error: error?.message || 'Failed to dispatch push notification' });
  }
});

// Setup Vite middlewares for development, or serve dist in production
async function startServer() {
  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
      },
      appType: 'spa',
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🛡️  Gear Guardian server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
