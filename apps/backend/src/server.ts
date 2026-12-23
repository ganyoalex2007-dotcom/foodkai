import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import OpenAI from 'openai';
import { z } from 'zod';
import type { Dossier, FinalConclusion, VisionExtraction } from '@foodkai/shared';
import { buildFoodkaiSystemPrompt } from './prompts/foodkaiPrompt.js';

const app = express();
const port = Number(process.env.PORT || 4000);
const model = process.env.OPENAI_MODEL || 'gpt-4o';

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

app.get('/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'foodkai-backend',
    openaiConfigured: Boolean(process.env.OPENAI_API_KEY?.trim()),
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
    const completion = await openai.chat.completions.create({
      model,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: `Tu es FOODKAI VISION. Extrais uniquement les informations visibles dans la capture (${sport}, ${mode}). Ne devine jamais ce qui est illisible. Retourne un JSON avec : teams (string[]), players (string[]), competition (string|null), eventDateTime (string|null), score (string|null), minute (string|null), period (string|null), statistics (object), markets (array of {name, selection, odds, handicap?, line?}), unreadableFields (string[]), multipleEventsDetected (boolean), rawSummary (string).`,
        },
        {
          role: 'user',
          content: [
            { type: 'text', text: 'Analyse cette capture sportive.' },
            {
              type: 'image_url',
              image_url: { url: `data:${mimeType};base64,${base64Image}` },
            },
          ],
        },
      ],
    });

    const content = completion.choices[0]?.message?.content || '{}';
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
    const completion = await openai.chat.completions.create({
      model,
      response_format: { type: 'json_object' },
      messages: [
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

    const raw = completion.choices[0]?.message?.content || '{}';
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

app.listen(port, () => {
  console.log(`FOODKAI backend listening on http://localhost:${port}`);
});
