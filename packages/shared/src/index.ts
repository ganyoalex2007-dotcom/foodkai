export type SportType =
  | 'football'
  | 'tennis'
  | 'basketball'
  | 'volleyball'
  | 'hockey'
  | 'baseball'
  | 'rugby'
  | 'handball'
  | 'combat';

export type AnalysisMode = 'PREMATCH' | 'LIVE';

export type DossierStatus = 'DRAFT' | 'IN_PROGRESS' | 'COMPLETED' | 'SUSPENDED';

export type ProgressiveCommand =
  | 'ADD_INFO'
  | 'ADD_CAPTURE'
  | 'REFRESH_SEARCH'
  | 'CONTINUE_ANALYSIS'
  | 'RESUME_DOSSIER'
  | 'FINISH_ANALYSIS';

export type PredictionOutcome = 'PENDING' | 'WON' | 'LOST' | 'VOID';

export interface CaptureItem {
  id: string;
  uri: string;
  createdAt: string;
  sourceHint?: string;
  extraction?: VisionExtraction;
}

export interface VisionMarket {
  name: string;
  selection: string;
  odds: number;
  handicap?: string;
  line?: string;
}

export interface VisionExtraction {
  teams: string[];
  players: string[];
  competition?: string;
  eventDateTime?: string;
  score?: string;
  minute?: string;
  period?: string;
  statistics: Record<string, string | number>;
  markets: VisionMarket[];
  unreadableFields: string[];
  multipleEventsDetected: boolean;
  rawSummary: string;
}

export interface SearchSourceRecord {
  id: string;
  source: string;
  url?: string;
  information: string;
  publishedAt?: string;
  consultedAt: string;
  reliability: 'HIGH' | 'MEDIUM' | 'LOW';
  contradictions?: string;
}

export interface ProgressiveDiff {
  alreadyKnown: string[];
  newInformation: string[];
  contradictory: string[];
  confirmed: string[];
  unverified: string[];
  missing: string[];
  requiresRecalculation: boolean;
}

export interface MarketEvaluation {
  marketName: string;
  prediction: string;
  bookmakerOdds: number;
  estimatedProbability: number; // 0 to 1
  impliedProbability: number; // 1 / bookmakerOdds
  minAcceptableOdds: number;
  hasStatisticalEdge: boolean;
  argumentsFor: string[];
  argumentsAgainst: string[];
  uncertainties: string[];
}

export interface FinalConclusion {
  evenement: string;
  sport: string;
  competition: string;
  mode: AnalysisMode;
  marcheFinalRetenu: string;
  prediction: string;
  coteBookmaker: number | null;
  probabiliteEstimee: number | null; // percentage 0-100
  coteMinimaleAcceptable: number | null;
  argumentsPrincipaux: string[];
  risques: string[];
  contreAnalyse: string;
  decisionFinale: 'PARI RETENU' | 'AUCUN PARI RECOMMANDÉ';
  generatedAt: string;
}

export interface Dossier {
  id: string;
  sport: SportType;
  mode: AnalysisMode;
  eventTitle: string;
  competition: string;
  status: DossierStatus;
  providedInfo: string[];
  captures: CaptureItem[];
  collectedStats: Record<string, string | number>;
  sources: SearchSourceRecord[];
  observedOdds: VisionMarket[];
  previousAnalyses: string[];
  progressiveDiff?: ProgressiveDiff;
  conclusion?: FinalConclusion;
  outcome: PredictionOutcome;
  createdAt: string;
  updatedAt: string;
}

export interface PerformanceSummary {
  totalAnalyses: number;
  won: number;
  lost: number;
  voided: number;
  pending: number;
  winRate: number; // percentage
  roi: number; // percentage
  bySport: Record<string, { total: number; won: number; lost: number }>;
  byMarket: Record<string, { total: number; won: number; lost: number }>;
}

export interface DailyCouponLeg {
  match: string;
  competition: string;
  sport: SportType;
  market: string; // e.g., Corners +8.5, Tirs cadrés +3.5, 1X, V1, 1ère mi-temps +0.5 buts, Fautes
  selection: string;
  odds: number;
  justification: string;
}

export interface DailyCoupon {
  id: string;
  title: string; // "COUPON COTE 2" | "COUPON COTE 3"
  targetOdds: number;
  totalOdds: number;
  status: 'RECOMMANDÉ' | 'AUCUN COUPON RECOMMANDÉ';
  legs: DailyCouponLeg[];
  risks: string[];
  generatedAt: string;
}

export interface DailyCouponsResponse {
  date: string;
  coupon2: DailyCoupon;
  coupon3: DailyCoupon;
}

export const SPORT_LABELS: Record<SportType, string> = {
  football: 'Football',
  tennis: 'Tennis',
  basketball: 'Basketball',
  volleyball: 'Volleyball',
  hockey: 'Hockey',
  baseball: 'Baseball',
  rugby: 'Rugby',
  handball: 'Handball',
  combat: 'Sports de combat',
};
