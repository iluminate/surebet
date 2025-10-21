export type MarketType = 'goles' | 'tarjetas' | 'resultado';
export type OutcomeType = 'over' | 'under' | 'si' | 'no' | 'local' | 'empate' | 'visitante';

export interface BetData {
  bookmaker: string;
  market: MarketType;
  event: string;
  outcome: OutcomeType;
  odd: number;
  threshold?: number; // Para mercados como over/under 2.5 goles
}

export interface SurebetResult {
  event: string;
  market: MarketType;
  threshold?: number;
  best_odds: {
    option1: number;
    option2: number;
  };
  option1_name: string; // "Over 2.5", "Sí", "Local", etc.
  option2_name: string; // "Under 2.5", "No", "Visitante", etc.
  arbitrage_index: number;
  surebet_odd: number;
  profit_pct: number;
  is_surebet: boolean;
}

export interface EmailRecipient {
  email: string;
  active?: boolean;
}

export interface EmailConfig {
  host: string;
  port: number;
  secure: boolean;
  auth: {
    user: string;
    pass: string;
  };
  from: string;
  to: string[];
}

export interface ScrapingResult {
  bookmaker: string;
  bets: BetData[];
  timestamp: Date;
  success: boolean;
  error?: string;
}