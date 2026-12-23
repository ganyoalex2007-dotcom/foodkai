import * as SQLite from 'expo-sqlite';
import type { Dossier, PerformanceSummary, PredictionOutcome } from '@foodkai/shared';

const DB_NAME = 'foodkai.db';

let dbInstance: SQLite.SQLiteDatabase | null = null;

function getDb(): SQLite.SQLiteDatabase {
  if (!dbInstance) {
    dbInstance = SQLite.openDatabaseSync(DB_NAME);
    dbInstance.execSync(`
      CREATE TABLE IF NOT EXISTS dossiers (
        id TEXT PRIMARY KEY NOT NULL,
        sport TEXT NOT NULL,
        mode TEXT NOT NULL,
        event_title TEXT NOT NULL,
        competition TEXT NOT NULL,
        status TEXT NOT NULL,
        outcome TEXT NOT NULL DEFAULT 'PENDING',
        payload TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL
      );
    `);
  }
  return dbInstance;
}

export function saveDossier(dossier: Dossier): void {
  const db = getDb();
  db.runSync(
    `INSERT OR REPLACE INTO dossiers (
      id, sport, mode, event_title, competition, status, outcome, payload, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      dossier.id,
      dossier.sport,
      dossier.mode,
      dossier.eventTitle,
      dossier.competition,
      dossier.status,
      dossier.outcome,
      JSON.stringify(dossier),
      dossier.createdAt,
      dossier.updatedAt,
    ]
  );
}

export function getDossierById(id: string): Dossier | null {
  const db = getDb();
  const row = db.getFirstSync<{ payload: string }>(
    'SELECT payload FROM dossiers WHERE id = ?',
    [id]
  );
  if (!row) return null;
  return JSON.parse(row.payload) as Dossier;
}

export function listDossiers(): Dossier[] {
  const db = getDb();
  const rows = db.getAllSync<{ payload: string }>(
    'SELECT payload FROM dossiers ORDER BY updated_at DESC'
  );
  return rows.map((r) => JSON.parse(r.payload) as Dossier);
}

export function updateDossierOutcome(id: string, outcome: PredictionOutcome): void {
  const existing = getDossierById(id);
  if (!existing) return;
  existing.outcome = outcome;
  existing.updatedAt = new Date().toISOString();
  saveDossier(existing);
}

export function deleteDossier(id: string): void {
  const db = getDb();
  db.runSync('DELETE FROM dossiers WHERE id = ?', [id]);
}

export function getSetting(key: string, fallback = ''): string {
  const db = getDb();
  const row = db.getFirstSync<{ value: string }>(
    'SELECT value FROM settings WHERE key = ?',
    [key]
  );
  return row ? row.value : fallback;
}

export function setSetting(key: string, value: string): void {
  const db = getDb();
  db.runSync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [key, value]);
}

export function computePerformanceSummary(): PerformanceSummary {
  const dossiers = listDossiers().filter((d) => d.conclusion);
  let won = 0;
  let lost = 0;
  let voided = 0;
  let pending = 0;
  let totalProfit = 0;
  let staked = 0;

  const bySport: Record<string, { total: number; won: number; lost: number }> = {};
  const byMarket: Record<string, { total: number; won: number; lost: number }> = {};

  for (const d of dossiers) {
    if (!d.conclusion || d.conclusion.decisionFinale !== 'PARI RETENU') continue;

    const sportKey = d.sport;
    if (!bySport[sportKey]) bySport[sportKey] = { total: 0, won: 0, lost: 0 };
    bySport[sportKey].total += 1;

    const marketKey = d.conclusion.marcheFinalRetenu || 'Autre';
    if (!byMarket[marketKey]) byMarket[marketKey] = { total: 0, won: 0, lost: 0 };
    byMarket[marketKey].total += 1;

    const odds = d.conclusion.coteBookmaker ?? 0;

    if (d.outcome === 'WON') {
      won += 1;
      bySport[sportKey].won += 1;
      byMarket[marketKey].won += 1;
      if (odds > 1) {
        totalProfit += odds - 1;
        staked += 1;
      }
    } else if (d.outcome === 'LOST') {
      lost += 1;
      bySport[sportKey].lost += 1;
      byMarket[marketKey].lost += 1;
      totalProfit -= 1;
      staked += 1;
    } else if (d.outcome === 'VOID') {
      voided += 1;
    } else {
      pending += 1;
    }
  }

  const settled = won + lost;
  const winRate = settled > 0 ? Math.round((won / settled) * 1000) / 10 : 0;
  const roi = staked > 0 ? Math.round((totalProfit / staked) * 1000) / 10 : 0;

  return {
    totalAnalyses: dossiers.length,
    won,
    lost,
    voided,
    pending,
    winRate,
    roi,
    bySport,
    byMarket,
  };
}
