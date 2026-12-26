import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

interface ItineraryRequestBody {
  days?: number;
  budgetTier?: 'backpacker' | 'comfort' | 'boutique';
  interests?: string[];
  pace?: 'relaxed' | 'balanced' | 'packed';
  area?: string;
  language?: 'en' | 'id' | 'ja' | 'zh';
  selectedPlaces?: Array<{
    name: string;
    category: string;
    area?: string;
    note?: string;
  }>;
}

const LANGUAGE_LABELS: Record<string, string> = {
  en: 'English',
  id: 'Bahasa Indonesia',
  ja: 'Japanese (日本語)',
  zh: 'Simplified Chinese (简体中文)',
};

const BUDGET_GUIDE: Record<string, string> = {
  backpacker: 'IDR 250,000 – 450,000 per day (homestays, warungs, angkot/scooter rental, free heritage spots)',
  comfort: 'IDR 600,000 – 1,200,000 per day (boutique hotels, specialty cafes, rideshare/private driver, curated UMKM visits)',
  boutique: 'IDR 1,500,000 – 3,000,000+ per day (highland resorts, guided Bromo/waterfall trips, artisan workshops, fine local dining)',
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/itinerary', async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({
          error: 'Itinerary service is not configured yet. Add GEMINI_API_KEY in Settings > Secrets.',
        });
      }

      const body = (req.body || {}) as ItineraryRequestBody;
      const days = Math.min(Math.max(Number(body.days) || 2, 1), 7);
      const budgetTier = ['backpacker', 'comfort', 'boutique'].includes(body.budgetTier || '')
        ? body.budgetTier!
        : 'comfort';
      const pace = ['relaxed', 'balanced', 'packed'].includes(body.pace || '')
        ? body.pace!
        : 'balanced';
      const language = ['en', 'id', 'ja', 'zh'].includes(body.language || '')
        ? body.language!
        : 'en';
      const area = typeof body.area === 'string' && body.area.trim()
        ? body.area.trim().slice(0, 80)
        : 'Malang City & Batu';
      const interests = Array.isArray(body.interests)
        ? body.interests.filter((x) => typeof x === 'string').map((x) => x.slice(0, 40)).slice(0, 6)
        : ['Specialty Cafes', 'Local UMKM', 'Nature & Waterfalls'];
      const selectedPlaces = Array.isArray(body.selectedPlaces)
        ? body.selectedPlaces.slice(0, 12).map((p) => ({
            name: String(p?.name || '').slice(0, 120),
            category: String(p?.category || '').slice(0, 40),
            area: String(p?.area || '').slice(0, 60),
          })).filter((p) => p.name.length > 0)
        : [];

      const placesContext = selectedPlaces.length > 0
        ? `Incorporate these traveler-saved spots naturally into the schedule where geographically sensible:\n${selectedPlaces.map((p) => `- ${p.name} (${p.category}${p.area ? `, ${p.area}` : ''})`).join('\n')}`
        : 'Recommend general activity themes and neighborhood clusters around Malang City (Klojen, Ijen, Kayutangan Heritage, Lowokwaru, Sukun), Batu Highlands, Dau, and Tumpang. For stop suggestions, use generic descriptive search phrases (e.g., "Kayutangan Heritage specialty cafe" or "Batu highland apple orchard") rather than inventing specific street addresses, phone numbers, or ratings.';

      const prompt = [
        `Create a practical, geographically logical ${days}-day travel itinerary for ${area}, East Java, Indonesia.`,
        `Language for ALL text fields: ${LANGUAGE_LABELS[language]}.`,
        `Budget tier: ${budgetTier} (${BUDGET_GUIDE[budgetTier]}).`,
        `Travel pace: ${pace}.`,
        `Interests: ${interests.join(', ')}.`,
        placesContext,
        'Rules:',
        '- Group nearby neighborhoods on the same day to minimize Malang/Batu traffic.',
        '- Never fabricate exact street addresses, phone numbers, opening hours, or star ratings.',
        '- Include realistic IDR cost estimates per day and overall.',
        '- Include a short practical transport & offline-prep tip (e.g. mountain signal near Tumpang/Bromo/Batu).',
      ].join('\n\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction:
          'You are an experienced local travel planner for Malang Raya (Malang City, Batu, and Malang Regency), East Java. Be concise, practical, budget-honest, and respectful of local UMKM communities. Always respond strictly in the requested language and JSON schema.',
        generation_config: {
          thinking_level: 'low',
        },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              summary: { type: 'string' },
              estimatedBudgetIdr: { type: 'string' },
              transportTip: { type: 'string' },
              offlineTip: { type: 'string' },
              daysPlan: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    day: { type: 'integer' },
                    theme: { type: 'string' },
                    dayCostIdr: { type: 'string' },
                    stops: {
                      type: 'array',
                      items: {
                        type: 'object',
                        properties: {
                          timeSlot: { type: 'string' },
                          title: { type: 'string' },
                          searchQuery: { type: 'string' },
                          category: { type: 'string' },
                          area: { type: 'string' },
                          duration: { type: 'string' },
                          budgetNote: { type: 'string' },
                          description: { type: 'string' },
                        },
                        required: [
                          'timeSlot',
                          'title',
                          'searchQuery',
                          'category',
                          'area',
                          'duration',
                          'budgetNote',
                          'description',
                        ],
                      },
                    },
                  },
                  required: ['day', 'theme', 'dayCostIdr', 'stops'],
                },
              },
            },
            required: ['title', 'summary', 'estimatedBudgetIdr', 'transportTip', 'offlineTip', 'daysPlan'],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        return res.status(502).json({ error: 'Empty response received while generating itinerary.' });
      }

      const itinerary = JSON.parse(rawText);
      return res.json({ itinerary });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to generate itinerary.';
      console.error('Itinerary API error:', msg);
      return res.status(500).json({ error: msg });
    }
  });

  if (isProduction) {
    const distDir = path.resolve(__dirname);
    const publicDist = fs.existsSync(path.join(distDir, 'index.html'))
      ? distDir
      : path.resolve(process.cwd(), 'dist');

    app.use(express.static(publicDist));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(publicDist, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Malang Atlas server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
