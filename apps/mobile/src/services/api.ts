import type {
  AnalysisMode,
  DailyCouponsResponse,
  Dossier,
  ProgressiveCommand,
  SportType,
  VisionExtraction,
} from '@foodkai/shared';
import { getSetting } from '@/db/database';

const DEFAULT_API_URL = 'http://10.0.2.2:4000';

export function getApiBaseUrl(): string {
  const saved = getSetting('backend_url', '');
  return saved.trim() || DEFAULT_API_URL;
}

export async function checkBackendHealth(): Promise<{ ok: boolean; openaiConfigured: boolean }> {
  const res = await fetch(`${getApiBaseUrl()}/health`);
  if (!res.ok) {
    throw new Error(`Backend indisponible (${res.status})`);
  }
  return res.json();
}

export async function saveOpenAiKey(
  openaiApiKey: string
): Promise<{ ok: boolean; openaiConfigured: boolean }> {
  const res = await fetch(`${getApiBaseUrl()}/api/config`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ openaiApiKey }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Erreur configuration clé API' }));
    throw new Error(err.error || `Erreur HTTP ${res.status}`);
  }
  return res.json();
}

export async function analyzeVisionCapture(params: {
  base64Image: string;
  mimeType?: string;
  sport: SportType;
  mode: AnalysisMode;
}): Promise<VisionExtraction> {
  const res = await fetch(`${getApiBaseUrl()}/api/vision`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Erreur analyse image' }));
    throw new Error(err.error || `Erreur HTTP ${res.status}`);
  }
  return res.json();
}

export async function runDossierAnalysis(
  dossier: Dossier,
  command: ProgressiveCommand
): Promise<Dossier> {
  const res = await fetch(`${getApiBaseUrl()}/api/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ dossier, command }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Erreur analyse dossier' }));
    throw new Error(err.error || `Erreur HTTP ${res.status}`);
  }
  return res.json();
}

export async function fetchDailyCoupons(): Promise<DailyCouponsResponse> {
  const res = await fetch(`${getApiBaseUrl()}/api/coupons/daily`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Erreur coupons du jour' }));
    throw new Error(err.error || `Erreur HTTP ${res.status}`);
  }
  return res.json();
}
