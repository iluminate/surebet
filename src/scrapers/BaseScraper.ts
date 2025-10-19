import { BetData, ScrapingResult } from '../types';

interface FetchResponse {
  data: any;
  status: number;
  statusText: string;
}

export abstract class BaseScraper {
  protected readonly bookmakerName: string;
  protected readonly timeout: number;

  constructor(bookmakerName: string, timeout: number = 10000) {
    this.bookmakerName = bookmakerName;
    this.timeout = timeout;
  }

  abstract scrape(): Promise<ScrapingResult>;

  protected async makeRequest(url: string, headers?: Record<string, string>): Promise<FetchResponse> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36',
          ...headers
        },
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      let data: any;
      const contentType = response.headers.get('content-type');
      
      if (contentType && contentType.includes('application/json')) {
        data = await response.json();
      } else {
        data = await response.text();
      }

      return {
        data,
        status: response.status,
        statusText: response.statusText
      };
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error(`Request timeout for ${url}`);
      }
      throw new Error(`Request failed for ${url}: ${error}`);
    }
  }

  protected extractFromJson(data: any, path: string): any {
    const keys = path.split('.');
    let result = data;
    
    for (const key of keys) {
      if (result === null || result === undefined) {
        return null;
      }
      
      if (key.includes('[') && key.includes(']')) {
        const [arrayKey, indexStr] = key.split('[');
        const index = parseInt(indexStr.replace(']', ''));
        result = result[arrayKey]?.[index];
      } else {
        result = result[key];
      }
    }
    
    return result;
  }

  protected normalizeOdd(oddValue: string | number): number {
    if (typeof oddValue === 'number') {
      return oddValue;
    }
    
    const cleanValue = oddValue.toString().replace(/[^\d.,]/g, '');
    const numericValue = parseFloat(cleanValue.replace(',', '.'));
    
    if (isNaN(numericValue) || numericValue <= 0) {
      throw new Error(`Invalid odd value: ${oddValue}`);
    }
    
    return numericValue;
  }

  protected createBetData(
    market: string,
    event: string,
    outcome: 'local' | 'empate' | 'visitante',
    odd: string | number
  ): BetData {
    return {
      bookmaker: this.bookmakerName,
      market,
      event,
      outcome,
      odd: this.normalizeOdd(odd)
    };
  }

  protected validateOutcome(outcome: string): 'local' | 'empate' | 'visitante' {
    const normalizedOutcome = outcome.toLowerCase().trim();
    
    if (normalizedOutcome.includes('local') || normalizedOutcome === '1') {
      return 'local';
    }
    if (normalizedOutcome.includes('empate') || normalizedOutcome.includes('draw') || normalizedOutcome === 'x') {
      return 'empate';
    }
    if (normalizedOutcome.includes('visitante') || normalizedOutcome.includes('away') || normalizedOutcome === '2') {
      return 'visitante';
    }
    
    throw new Error(`Invalid outcome: ${outcome}`);
  }

  protected handleError(error: unknown, context: string): ScrapingResult {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error(`Error in ${this.bookmakerName} scraper (${context}):`, errorMessage);
    
    return {
      bookmaker: this.bookmakerName,
      bets: [],
      timestamp: new Date(),
      success: false,
      error: errorMessage
    };
  }

  protected createSuccessResult(bets: BetData[]): ScrapingResult {
    return {
      bookmaker: this.bookmakerName,
      bets,
      timestamp: new Date(),
      success: true
    };
  }
}