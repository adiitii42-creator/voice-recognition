import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const DEFAULT_ALLOWED_ORIGINS = new Set([
  'https://voice-recognition-theta.vercel.app',
  'https://voice-recognition-naxr.onrender.com',
  'http://localhost:3000',
  'http://localhost:5173',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:5173',
]);
const VERCEL_PREVIEW_RE = /^https:\/\/voice-recognition-[a-z0-9-]+\.vercel\.app$/i;

function resolveAllowedOrigin(origin: string | undefined): string {
  const configured = [process.env.ALLOWED_ORIGINS, process.env.FRONTEND_URL]
    .filter((v): v is string => Boolean(v && v.trim()))
    .flatMap((v) => v.split(','))
    .map((v) => v.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  if (!origin) {
    return '*';
  }

  const normalizedOrigin = origin.replace(/\/+$/, '');
  if (configured.length > 0) {
    if (
      configured.includes('*') ||
      configured.includes(normalizedOrigin) ||
      DEFAULT_ALLOWED_ORIGINS.has(normalizedOrigin)
    ) {
      return normalizedOrigin;
    }
    return configured[0];
  }

  if (DEFAULT_ALLOWED_ORIGINS.has(normalizedOrigin) || VERCEL_PREVIEW_RE.test(normalizedOrigin)) {
    return normalizedOrigin;
  }

  return '*';
}
const ALLOWED_MIME_TYPES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'audio/mp4',
  'audio/m4a',
  'audio/x-m4a',
  'audio/aac',
  'audio/webm',
  'audio/ogg',
]);

const MAX_BASE64_LENGTH = 26_000_000; // ~19.5 MB binary

interface AcousticMetricsInput {
  durationSec: number;
  sampleRate: number;
  rmsMean: number;
  rmsVariance: number;
  dynamicRangeDb: number;
  zcrMean: number;
  zcrVariance: number;
  silenceRatio: number;
  pauseRegularity: number;
  spectralFlatness: number;
  highFreqRolloffRatio: number;
}

interface ContextFlagsInput {
  urgentMoneyRequest?: boolean;
  asksForOtpOrCredentials?: boolean;
  createsPanicOrSecrecy?: boolean;
  unverifiedCallerIdentity?: boolean;
}

interface AnalyzeRequestBody {
  audioBase64?: string;
  mimeType?: string;
  fileName?: string;
  fileSizeBytes?: number;
  acousticMetrics?: AcousticMetricsInput;
  contextFlags?: ContextFlagsInput;
  preferDemoMode?: boolean;
  sampleHintId?: string;
}

function getConfiguredApiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return key;
}

function normalizeMimeType(rawMime: string): string {
  const cleaned = rawMime.split(';')[0].trim().toLowerCase();
  if (cleaned === 'audio/m4a' || cleaned === 'audio/x-m4a') {
    return 'audio/mp4';
  }
  if (cleaned === 'audio/x-wav' || cleaned === 'audio/wave') {
    return 'audio/wav';
  }
  if (cleaned === 'audio/mp3') {
    return 'audio/mpeg';
  }
  return cleaned;
}

function clampNumber(val: unknown, fallback: number, min: number, max: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) {
    return fallback;
  }
  return Math.max(min, Math.min(max, val));
}

function buildDemoAnalysis(
  fileName: string,
  metrics: AcousticMetricsInput,
  flags: ContextFlagsInput,
  sampleHintId?: string
) {
  let score = 22;
  const characteristics: string[] = [];
  const warnings: string[] = [];

  // Evaluate Web Audio API signal telemetry transparently
  if (metrics.dynamicRangeDb < 14) {
    score += 18;
    characteristics.push(
      `Compressed dynamic range (${metrics.dynamicRangeDb.toFixed(1)} dB), which can occur in neural vocoders or heavily compressed VoIP calls.`
    );
  } else {
    characteristics.push(
      `Natural vocal loudness variation (${metrics.dynamicRangeDb.toFixed(1)} dB dynamic range) observed across speech segments.`
    );
  }

  if (metrics.zcrVariance < 0.0025) {
    score += 14;
    characteristics.push(
      'Unusually uniform zero-crossing transitions suggesting low micro-prosody jitter or synthetic smoothing.'
    );
  } else {
    characteristics.push(
      'Organic consonant-to-vowel zero-crossing variation consistent with natural breath and articulatory dynamics.'
    );
  }

  if (metrics.pauseRegularity > 0.72 && metrics.silenceRatio > 0.08) {
    score += 16;
    characteristics.push(
      `Highly uniform inter-phrase pause intervals (regularity index ${(metrics.pauseRegularity * 100).toFixed(0)}%) that often appear in stitched or TTS-generated speech.`
    );
  } else if (metrics.silenceRatio < 0.03 && metrics.durationSec > 4) {
    score += 12;
    characteristics.push(
      'Minimal natural breathing gaps detected across the recording, reducing organic conversational cadence.'
    );
  } else {
    characteristics.push(
      `Balanced pause distribution (${(metrics.silenceRatio * 100).toFixed(0)}% silence ratio) with non-uniform phrasing.`
    );
  }

  if (metrics.highFreqRolloffRatio < 0.12) {
    score += 10;
    characteristics.push(
      'Sharp high-frequency spectral roll-off above 4 kHz—common in both low-bitrate neural clones and standard phone codecs.'
    );
  }

  if (metrics.spectralFlatness > 0.42) {
    score += 8;
    warnings.push('Elevated broadband noise floor or robotic harmonic flattening detected in mid-band frequencies.');
  }

  // Context-based social engineering risk indicators
  if (flags.urgentMoneyRequest) {
    score += 18;
    warnings.push('Caller context includes an urgent money transfer or payment request—the #1 trigger in voice cloning fraud.');
  }
  if (flags.asksForOtpOrCredentials) {
    score += 20;
    warnings.push('Request involves one-time passcodes (OTP) or banking credentials, which legitimate contacts never require by voice.');
  }
  if (flags.createsPanicOrSecrecy) {
    score += 15;
    warnings.push('High emotional pressure, panic, or urgency cues designed to bypass rational verification.');
  }
  if (flags.unverifiedCallerIdentity) {
    score += 12;
    warnings.push('Caller identity has not yet been confirmed through a known saved phone number or separate channel.');
  }

  // Sample demonstration tuning for realistic educational calibration
  let transcript =
    'Demo Mode does not run speech-to-text transcription. Connect a Gemini API key in server secrets for multimodal transcript and behavioral analysis.';
  if (sampleHintId === 'sample-scam') {
    score = Math.max(score, 78);
    transcript =
      '[Sample Scenario] "Hey, please don\'t ask questions right now—my phone broke and I\'m using a stranger\'s number. I had a fender bender and need $1,850 wired immediately before they impound the car. Please don\'t tell Dad yet."';
    warnings.unshift(
      'High-urgency isolation tactic ("don\'t ask questions", "stranger\'s number") combined with flat prosody cadence.'
    );
  } else if (sampleHintId === 'sample-ambiguous') {
    score = Math.min(Math.max(score, 48), 62);
    transcript =
      '[Sample Scenario] "Hi, it\'s me—I\'m calling from a noisy terminal gate because my flight was rebooked and my card declined at the counter. Can you send me the confirmation code that just went to your phone?"';
    warnings.unshift(
      'Ambiguous cellular compression masks vocal micro-textures; high risk stems primarily from the OTP/verification-code request.'
    );
  } else if (sampleHintId === 'sample-organic') {
    score = Math.min(score, 26);
    transcript =
      '[Sample Scenario] "Hey! Just wanted to let you know I dropped off the groceries on the porch. Give me a ring back on my usual number whenever you\'re free tonight."';
  }

  const clampedScore = Math.max(8, Math.min(92, Math.round(score)));
  const riskCategory: 'Low' | 'Medium' | 'High' =
    clampedScore >= 65 ? 'High' : clampedScore >= 38 ? 'Medium' : 'Low';

  const uncertaintyMargin = riskCategory === 'Medium' ? 18 : 14;

  const explanation =
    riskCategory === 'High'
      ? `In Demo Analysis Mode, "${fileName}" exhibits multiple acoustic regularity markers alongside high-risk social engineering signals. While these indicators raise strong concern, acoustic analysis alone cannot prove whether a voice is synthetic or real—treat the request as unverified until confirmed independently.`
      : riskCategory === 'Medium'
      ? `In Demo Analysis Mode, "${fileName}" shows mixed or ambiguous acoustic characteristics. Compression, background noise, or microphone quality can mimic synthetic artifacts (false positives), so independent callback verification is essential before acting.`
      : `In Demo Analysis Mode, "${fileName}" displays mostly natural dynamic range and phrasing variation with lower apparent synthetic risk. However, high-fidelity AI clones can still sound natural (false negatives), so always verify unusual requests via a saved contact number.`;

  const recommendedActions = [
    'Do not transfer funds, buy gift cards, or share one-time passcodes based solely on voice familiarity.',
    'Hang up and call the person back using their previously saved phone number in your contacts—never the incoming caller ID.',
    'Run the Family SafeWord Protocol checklist and confirm via an independent messaging channel.',
  ];

  return {
    analysisMode: 'demo' as const,
    modelUsed: 'Web Audio Acoustic Telemetry + Heuristic Demo Mode',
    riskCategory,
    indicativeScore: clampedScore,
    uncertaintyMargin,
    confidenceLabel: `Probabilistic estimate (${clampedScore}% ± ${uncertaintyMargin}% uncertainty)`,
    transcript,
    detectedCharacteristics: characteristics.slice(0, 5),
    warningSigns:
      warnings.length > 0
        ? warnings.slice(0, 5)
        : ['No acute social-engineering red flags selected, though acoustic verification remains probabilistic.'],
    simpleExplanation: explanation,
    limitationsNote:
      'Demo Analysis Mode inspects real Web Audio signal statistics (RMS variance, zero-crossing stability, pause distribution, spectral balance) without a live neural classifier. Phone network compression, illness, or background noise can trigger false positives, while advanced clones can evade basic heuristics (false negatives).',
    recommendedActions,
  };
}

async function startServer() {
  const app = express();

  app.use((req: Request, res: Response, next: NextFunction) => {
    const allowOrigin = resolveAllowedOrigin(req.headers.origin);
    res.setHeader('Access-Control-Allow-Origin', allowOrigin);
    if (allowOrigin !== '*') {
      res.setHeader('Vary', 'Origin');
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Max-Age', '86400');

    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }
    next();
  });

  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    const aiConfigured = Boolean(getConfiguredApiKey());
    res.json({ ok: true, aiConfigured });
  });

  app.post('/api/analyze-voice', async (req: Request, res: Response) => {
    try {
      const body = (req.body || {}) as AnalyzeRequestBody;
      const fileName = typeof body.fileName === 'string' && body.fileName.trim()
        ? body.fileName.trim().slice(0, 140)
        : 'uploaded-audio';
      const rawMime = typeof body.mimeType === 'string' ? body.mimeType : '';
      const cleanMime = rawMime.split(';')[0].trim().toLowerCase();

      if (!ALLOWED_MIME_TYPES.has(cleanMime)) {
        res.status(400).json({
          error: 'Unsupported audio format. Please upload an MP3, WAV, M4A, OGG, or WebM recording.',
        });
        return;
      }

      if (typeof body.audioBase64 !== 'string' || body.audioBase64.length < 16) {
        res.status(400).json({ error: 'Audio payload is missing or empty.' });
        return;
      }

      if (body.audioBase64.length > MAX_BASE64_LENGTH) {
        res.status(413).json({ error: 'Audio file exceeds the 19 MB analysis limit.' });
        return;
      }

      const rawMetrics = body.acousticMetrics || ({} as AcousticMetricsInput);
      const metrics: AcousticMetricsInput = {
        durationSec: clampNumber(rawMetrics.durationSec, 5, 0.1, 3600),
        sampleRate: clampNumber(rawMetrics.sampleRate, 44100, 8000, 192000),
        rmsMean: clampNumber(rawMetrics.rmsMean, 0.1, 0, 1),
        rmsVariance: clampNumber(rawMetrics.rmsVariance, 0.01, 0, 1),
        dynamicRangeDb: clampNumber(rawMetrics.dynamicRangeDb, 18, 0, 96),
        zcrMean: clampNumber(rawMetrics.zcrMean, 0.08, 0, 1),
        zcrVariance: clampNumber(rawMetrics.zcrVariance, 0.004, 0, 1),
        silenceRatio: clampNumber(rawMetrics.silenceRatio, 0.15, 0, 1),
        pauseRegularity: clampNumber(rawMetrics.pauseRegularity, 0.4, 0, 1),
        spectralFlatness: clampNumber(rawMetrics.spectralFlatness, 0.25, 0, 1),
        highFreqRolloffRatio: clampNumber(rawMetrics.highFreqRolloffRatio, 0.2, 0, 1),
      };

      const flags: ContextFlagsInput = {
        urgentMoneyRequest: Boolean(body.contextFlags?.urgentMoneyRequest),
        asksForOtpOrCredentials: Boolean(body.contextFlags?.asksForOtpOrCredentials),
        createsPanicOrSecrecy: Boolean(body.contextFlags?.createsPanicOrSecrecy),
        unverifiedCallerIdentity: Boolean(body.contextFlags?.unverifiedCallerIdentity),
      };

      const apiKey = getConfiguredApiKey();
      if (!apiKey || body.preferDemoMode) {
        const demoResult = buildDemoAnalysis(fileName, metrics, flags, body.sampleHintId);
        res.json(demoResult);
        return;
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const normalizedMime = normalizeMimeType(cleanMime);
      const audioPart = {
        inlineData: {
          mimeType: normalizedMime,
          data: body.audioBase64,
        },
      };

      const promptText = `You are a cautious, evidence-based cybersecurity voice forensics and scam-awareness analyst for VoiceShield AI.
Analyze the attached audio recording ("${fileName}") alongside its measured Web Audio API signal telemetry and user-reported call context.

Measured Web Audio API telemetry:
- Duration: ${metrics.durationSec.toFixed(2)}s
- Sample rate: ${metrics.sampleRate} Hz
- Dynamic range: ${metrics.dynamicRangeDb.toFixed(1)} dB
- Zero-crossing rate mean / variance: ${metrics.zcrMean.toFixed(4)} / ${metrics.zcrVariance.toFixed(5)}
- Silence / pause ratio: ${(metrics.silenceRatio * 100).toFixed(1)}%
- Pause regularity index (0-1): ${metrics.pauseRegularity.toFixed(2)}
- Spectral flatness (0-1): ${metrics.spectralFlatness.toFixed(2)}
- High-frequency energy ratio: ${metrics.highFreqRolloffRatio.toFixed(2)}

User-reported call context flags:
- Requests urgent money transfer: ${flags.urgentMoneyRequest ? 'Yes' : 'No'}
- Asks for OTP or banking credentials: ${flags.asksForOtpOrCredentials ? 'Yes' : 'No'}
- Creates panic, pressure, or secrecy: ${flags.createsPanicOrSecrecy ? 'Yes' : 'No'}
- Caller identity unverified independently: ${flags.unverifiedCallerIdentity ? 'Yes' : 'No'}

CRITICAL ACCURACY & SAFETY RULES:
1. Voice analysis is strictly probabilistic, never definitive. NEVER claim the audio is "100% AI-generated" or "definitely real/authentic".
2. Evaluate speech cadence, unnatural pauses, flat prosody, splicing/background noise shifts, codec artifacts, AND social-engineering manipulation cues in what is spoken.
3. Explain false positives (phone compression, illness, room acoustics) and false negatives (high-quality clones) clearly in limitationsNote.
4. Keep explanations in clear, plain English suitable for everyday families and seniors.`;

      const responseSchema = {
        type: Type.OBJECT,
        properties: {
          riskCategory: {
            type: Type.STRING,
            description: 'Must be exactly one of: Low, Medium, High',
          },
          indicativeScore: {
            type: Type.INTEGER,
            description: 'Probabilistic risk indicator from 5 to 95 (never 0 or 100)',
          },
          uncertaintyMargin: {
            type: Type.INTEGER,
            description: 'Uncertainty margin in percentage points, typically 10 to 22',
          },
          transcript: {
            type: Type.STRING,
            description: 'Concise transcript of spoken words or brief description if non-verbal/tones only.',
          },
          detectedCharacteristics: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '3 to 5 plain-language acoustic & speech characteristics observed.',
          },
          warningSigns: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '2 to 5 potential synthetic or scam warning signs.',
          },
          simpleExplanation: {
            type: Type.STRING,
            description: '2 to 3 sentence plain-English summary emphasizing probabilistic uncertainty and identity verification.',
          },
          limitationsNote: {
            type: Type.STRING,
            description: 'Clear explanation of false positives, false negatives, and why voice analysis alone must not decide financial/emergency actions.',
          },
          recommendedActions: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '3 to 4 actionable verification steps (e.g., call saved number, use Family SafeWord).',
          },
        },
        required: [
          'riskCategory',
          'indicativeScore',
          'uncertaintyMargin',
          'transcript',
          'detectedCharacteristics',
          'warningSigns',
          'simpleExplanation',
          'limitationsNote',
          'recommendedActions',
        ],
      };

      const aiResponse = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts: [audioPart, { text: promptText }] },
        config: {
          systemInstruction:
            'You are VoiceShield AI, a cybersecurity voice-risk and scam-awareness analyzer. Return strictly valid JSON matching the schema. Be objective, cautious about uncertainty, and prioritize user safety.',
          responseMimeType: 'application/json',
          responseSchema,
        },
      });

      const rawText = (aiResponse.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Gemini AI returned an empty analysis response. Please retry.' });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        riskCategory?: string;
        indicativeScore?: number;
        uncertaintyMargin?: number;
        transcript?: string;
        detectedCharacteristics?: string[];
        warningSigns?: string[];
        simpleExplanation?: string;
        limitationsNote?: string;
        recommendedActions?: string[];
      };

      const normalizedRisk: 'Low' | 'Medium' | 'High' =
        parsed.riskCategory === 'High'
          ? 'High'
          : parsed.riskCategory === 'Medium'
          ? 'Medium'
          : 'Low';

      const score = clampNumber(parsed.indicativeScore, 50, 5, 95);
      const margin = clampNumber(parsed.uncertaintyMargin, 15, 8, 25);

      res.json({
        analysisMode: 'ai',
        modelUsed: 'gemini-4-hydrogen (Multimodal Audio + Telemetry)',
        riskCategory: normalizedRisk,
        indicativeScore: Math.round(score),
        uncertaintyMargin: Math.round(margin),
        confidenceLabel: `Probabilistic estimate (${Math.round(score)}% ± ${Math.round(margin)}% uncertainty)`,
        transcript: parsed.transcript || 'No intelligible speech detected.',
        detectedCharacteristics: Array.isArray(parsed.detectedCharacteristics)
          ? parsed.detectedCharacteristics.slice(0, 6)
          : [],
        warningSigns: Array.isArray(parsed.warningSigns) ? parsed.warningSigns.slice(0, 6) : [],
        simpleExplanation:
          parsed.simpleExplanation ||
          'Analysis completed. Treat any urgent request as unverified until confirmed through a saved contact channel.',
        limitationsNote:
          parsed.limitationsNote ||
          'AI-assisted voice assessment is probabilistic. Compression artifacts or illness can create false positives, while high-quality clones can cause false negatives.',
        recommendedActions: Array.isArray(parsed.recommendedActions)
          ? parsed.recommendedActions.slice(0, 5)
          : [
              'Call back on the person’s previously saved phone number.',
              'Verify using your Family SafeWord Protocol before sharing money or codes.',
            ],
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unexpected server error during voice analysis.';
      console.error('Voice analysis error:', message);
      const status =
        message.includes('403') || message.includes('PERMISSION_DENIED')
          ? 403
          : message.includes('429') || message.includes('RESOURCE_EXHAUSTED')
          ? 429
          : message.includes('400') || message.includes('API_KEY_INVALID')
          ? 400
          : 500;
      res.status(status).json({
        error: `Live AI analysis error: ${message}`,
      });
    }
  });

  // Optional live TTS generator for sample scam scenarios when API key is configured
  app.post('/api/sample-tts', async (req: Request, res: Response) => {
    try {
      const apiKey = getConfiguredApiKey();
      if (!apiKey) {
        res.status(400).json({ error: 'Gemini API key is not configured on the server.' });
        return;
      }
      const script = typeof req.body?.script === 'string' ? req.body.script.slice(0, 600) : '';
      const style = typeof req.body?.style === 'string' ? req.body.style.slice(0, 120) : 'Urgent, slightly rushed caller';
      const voiceName = req.body?.voiceName === 'Kore' || req.body?.voiceName === 'Puck' || req.body?.voiceName === 'Charon'
        ? req.body.voiceName
        : 'Puck';

      if (!script) {
        res.status(400).json({ error: 'Sample script is required.' });
        return;
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const ttsResponse = await ai.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: script,
                speechMetadata: { style },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      });

      const base64Audio = ttsResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        res.status(502).json({ error: 'TTS model returned no audio data.' });
        return;
      }

      res.json({ audioBase64: base64Audio, mimeType: 'audio/wav' });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'TTS generation failed.';
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VoiceShield AI server listening on http://localhost:${PORT}`);
  });
}

startServer();
