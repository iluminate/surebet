export interface BetData {
  bookmaker: string;
  market: string;
  event: string;
  outcome: 'local' | 'empate' | 'visitante';
  odd: number;
}

export interface SurebetResult {
  event: string;
  market: string;
  best_odds: {
    local: number;
    empate: number;
    visitante: number;
  };
  arbitrage_index: number;
  surebet_odd: number;
  profit_pct: number;
  is_surebet: boolean;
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