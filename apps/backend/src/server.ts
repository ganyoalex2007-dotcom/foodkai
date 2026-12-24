import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import OpenAI from 'openai';
import { z } from 'zod';
import type {
  DailyCouponsResponse,
  Dossier,
  FinalConclusion,
  VisionExtraction,
} from '@foodkai/shared';
import { buildFoodkaiSystemPrompt } from './prompts/foodkaiPrompt.js';
import { checkDbHealth } from './db/pool.js';

const app = express();
const port = Number(process.env.PORT || 4000);
const model = process.env.OPENAI_MODEL || 'gpt-6.3-astra';

app.use(cors());
app.use(express.json({ limit: '15mb' }));
app.use(
  rateLimit({
    windowMs: 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

function getOpenAIClient(): OpenAI | null {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey || !apiKey.trim()) return null;
  return new OpenAI({ apiKey });
}

app.get('/health', async (_req, res) => {
  const dbConnected = await checkDbHealth();
  res.json({
    ok: true,
    service: 'foodkai-backend',
    openaiConfigured: Boolean(process.env.OPENAI_API_KEY?.trim()),
    dbConnected,
  });
});

const configSchema = z.object({
  openaiApiKey: z.string().min(10, 'Clé API invalide'),
});

app.post('/api/config', (req, res) => {
  const parsed = configSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Clé API OpenAI invalide.' });
    return;
  }

  const key = parsed.data.openaiApiKey.trim();
  process.env.OPENAI_API_KEY = key;

  try {
    const envPath = path.resolve(process.cwd(), '.env');
    let content = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : 'PORT=4000\nOPENAI_MODEL=gpt-4o\n';
    if (/^OPENAI_API_KEY=.*/m.test(content)) {
      content = content.replace(/^OPENAI_API_KEY=.*/m, `OPENAI_API_KEY=${key}`);
    } else {
      content += `\nOPENAI_API_KEY=${key}\n`;
    }
    fs.writeFileSync(envPath, content, 'utf8');
  } catch (err) {
    console.error('Failed to persist .env:', err);
  }

  res.json({ ok: true, openaiConfigured: true });
});

const visionSchema = z.object({
  base64Image: z.string().min(10),
  mimeType: z.string().default('image/jpeg'),
  sport: z.string(),
  mode: z.enum(['PREMATCH', 'LIVE']),
});

app.post('/api/vision', async (req, res) => {
  const parsed = visionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Requête invalide', details: parsed.error.flatten() });
    return;
  }

  const openai = getOpenAIClient();
  if (!openai) {
    res.status(503).json({
      error: 'OPENAI_API_KEY non configurée sur le serveur FOODKAI.',
    });
    return;
  }

  try {
    const { base64Image, mimeType, sport, mode } = parsed.data;
    const response = await openai.responses.create({
      model,
      text: { format: { type: 'json_object' } },
      input: [
        {
          role: 'system',
          content: `Tu es FOODKAI VISION. Extrais uniquement les informations visibles dans la capture (${sport}, ${mode}). Ne devine jamais ce qui est illisible. Retourne un JSON avec : teams (string[]), players (string[]), competition (string|null), eventDateTime (string|null), score (string|null), minute (string|null), period (string|null), statistics (object), markets (array of {name, selection, odds, handicap?, line?}), unreadableFields (string[]), multipleEventsDetected (boolean), rawSummary (string).`,
        },
        {
          role: 'user',
          content: [
            { type: 'input_text', text: 'Analyse cette capture sportive.' },
            {
              type: 'input_image',
              image_url: `data:${mimeType};base64,${base64Image}`,
              detail: 'auto',
            },
          ],
        },
      ],
    });

    const content = response.output_text || '{}';
    const extraction = JSON.parse(content) as VisionExtraction;
    res.json(extraction);
  } catch (err) {
    console.error('Vision error:', err);
    res.status(500).json({ error: "Erreur lors de l'analyse de l'image." });
  }
});

const analyzeSchema = z.object({
  dossier: z.record(z.any()),
  command: z.enum([
    'ADD_INFO',
    'ADD_CAPTURE',
    'REFRESH_SEARCH',
    'CONTINUE_ANALYSIS',
    'RESUME_DOSSIER',
    'FINISH_ANALYSIS',
  ]),
});

app.post('/api/analyze', async (req, res) => {
  const parsed = analyzeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Dossier invalide', details: parsed.error.flatten() });
    return;
  }

  const openai = getOpenAIClient();
  if (!openai) {
    res.status(503).json({
      error: 'OPENAI_API_KEY non configurée sur le serveur FOODKAI.',
    });
    return;
  }

  const dossier = parsed.data.dossier as Dossier;
  const command = parsed.data.command;

  try {
    const response = await openai.responses.create({
      model,
      text: { format: { type: 'json_object' } },
      input: [
        {
          role: 'system',
          content: buildFoodkaiSystemPrompt(dossier.sport, dossier.mode),
        },
        {
          role: 'user',
          content: JSON.stringify({
            command,
            dossier: {
              eventTitle: dossier.eventTitle,
              competition: dossier.competition,
              sport: dossier.sport,
              mode: dossier.mode,
              providedInfo: dossier.providedInfo,
              observedOdds: dossier.observedOdds,
              collectedStats: dossier.collectedStats,
              previousAnalyses: dossier.previousAnalyses,
            },
            outputFormat: {
              evenement: 'string',
              sport: 'string',
              competition: 'string',
              mode: 'PREMATCH | LIVE',
              marcheFinalRetenu: 'string',
              prediction: 'string',
              coteBookmaker: 'number | null',
              probabiliteEstimee: 'number | null (0-100)',
              coteMinimaleAcceptable: 'number | null',
              argumentsPrincipaux: ['string'],
              risques: ['string'],
              contreAnalyse: 'string',
              decisionFinale: 'PARI RETENU | AUCUN PARI RECOMMANDÉ',
            },
          }),
        },
      ],
    });

    const raw = response.output_text || '{}';
    const conclusion = JSON.parse(raw) as Omit<FinalConclusion, 'generatedAt'>;

    const updatedDossier: Dossier = {
      ...dossier,
      status: command === 'FINISH_ANALYSIS' ? 'COMPLETED' : 'IN_PROGRESS',
      conclusion: {
        ...conclusion,
        generatedAt: new Date().toISOString(),
      },
      updatedAt: new Date().toISOString(),
    };

    res.json(updatedDossier);
  } catch (err) {
    console.error('Analyze error:', err);
    res.status(500).json({ error: "Erreur lors de l'analyse du dossier." });
  }
});

app.post('/api/coupons/daily', async (_req, res) => {
  const openai = getOpenAIClient();
  if (!openai) {
    res.status(503).json({
      error: 'OPENAI_API_KEY non configurée sur le serveur FOODKAI.',
    });
    return;
  }

  const today = new Date().toISOString().slice(0, 10);

  try {
    const response = await openai.responses.create({
      model,
      text: { format: { type: 'json_object' } },
      input: [
        {
          role: 'system',
          content: `Tu es FOODKAI COUPONS ENGINE. Date du jour : ${today}.
Construis automatiquement deux coupons bookmaker (style 1xBet) pour les événements sportifs du jour :
1. "COUPON COTE 2" : cote totale cible entre 1.85 et 2.25 (1 à 2 sélections haute fiabilité).
2. "COUPON COTE 3" : cote totale cible entre 2.80 et 3.35 (2 à 3 sélections maîtrisées).

IMPORTANT :
- Ne te limite PAS à la victoire (V1, V2, 1X, X2, 12). Exploite les marchés précis des bookmakers : Corners (Plus/Moins), Buts (Plus/Moins 1.5, 2.5, BTTS), Tirs cadrés, Fautes, Cartons jaunes, 1ère mi-temps (V1/V2/1X/Buts), Handicaps, Tennis (Jeux/Sets/Aces), Basketball (Points/Rebonds).
- Si les données du jour sont insuffisantes pour justifier un coupon solide, mets status = "AUCUN COUPON RECOMMANDÉ" et legs = [].
- Réponds uniquement en JSON valide respectant exactement :
{
  "date": "${today}",
  "coupon2": { "id": "c2_${today}", "title": "COUPON COTE 2", "targetOdds": 2.0, "totalOdds": number, "status": "RECOMMANDÉ" | "AUCUN COUPON RECOMMANDÉ", "legs": [{ "match": string, "competition": string, "sport": "football"|"tennis"|"basketball", "market": string, "selection": string, "odds": number, "justification": string }], "risks": [string], "generatedAt": "${new Date().toISOString()}" },
  "coupon3": { "id": "c3_${today}", "title": "COUPON COTE 3", "targetOdds": 3.0, "totalOdds": number, "status": "RECOMMANDÉ" | "AUCUN COUPON RECOMMANDÉ", "legs": [...], "risks": [string], "generatedAt": "${new Date().toISOString()}" }
}`,
        },
        {
          role: 'user',
          content: `Génère les coupons du jour (${today}) : Cote 2 et Cote 3.`,
        },
      ],
    });

    const data = JSON.parse(response.output_text || '{}') as DailyCouponsResponse;
    res.json(data);
  } catch (err) {
    console.error('Daily coupons error:', err);
    res.status(500).json({ error: 'Erreur lors de la génération des coupons du jour.' });
  }
});

app.listen(port, () => {
  console.log(`FOODKAI backend listening on http://localhost:${port}`);
});
