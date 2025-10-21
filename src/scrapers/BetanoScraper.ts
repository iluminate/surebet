import { BaseScraper } from './BaseScraper';
import { BetData, ScrapingResult } from '../types';
import { get } from 'lodash';

export class BetanoScraper extends BaseScraper {
  private readonly baseUrl = 'https://www.betano.pe/api/sport/futbol';
  private readonly leagues: string[];

  constructor(leagues: string[] = ['champions-league/champions-league/432g']) {
    super('Betano');
    this.leagues = leagues;
  }

  async scrape(): Promise<ScrapingResult> {
    try {
      const bets: BetData[] = [];

      for (const league of this.leagues) {
        try {
          const response = await this.makeRequest(`${this.baseUrl}/${league}`, {
            'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36',
            'Accept': 'application/json'
          });

          const leagueBets = this.parseApiResponse(response.data);
          bets.push(...leagueBets);
          
        } catch (error) {
          console.error(`Error scraping ${league}:`, error);
          continue;
        }
      }

      return this.createSuccessResult(bets);
    } catch (error) {
      return this.handleError(error, 'Betano scraping');
    }
  }

  private parseApiResponse(data: any): BetData[] {
    const bets: BetData[] = [];

    try {
      const blocks = get(data, 'data.blocks', []);
      
      for (const block of blocks) {
        const events = get(block, 'events', []);
        
        for (const event of events) {
          const eventName = get(event, 'name');
          if (!eventName) continue;

          const markets = get(event, 'markets', []);
          
          for (const market of markets) {
            const marketName = get(market, 'name');
            const selections = get(market, 'selections', []);
            
            const marketType = this.getMarketType(marketName);
            if (!marketType) continue;

            for (const selection of selections) {
              const outcomeName = get(selection, 'name');
              const odd = get(selection, 'price');
              
              if (!outcomeName || !odd) continue;

              const outcome = this.mapOutcome(outcomeName, marketType);
              if (!outcome) continue;

              bets.push(this.createBetData(
                marketType,
                eventName,
                outcome.type,
                odd,
                outcome.threshold
              ));
            }
          }
        }
      }
    } catch (error) {
      console.error('Error parsing Betano response:', error);
    }

    return bets;
  }

  private getMarketType(marketName: string): 'goles' | 'resultado' | null {
    if (!marketName) return null;
    
    const name = marketName.toLowerCase();
    
    if (name.includes('gol') || name.includes('total') || name.includes('over')) {
      return 'goles';
    }
    
    if (name.includes('winner') || name.includes('1x2') || name.includes('resultado')) {
      return 'resultado';
    }
    
    return null;
  }

  private mapOutcome(outcomeName: string, marketType: string): { type: any, threshold?: number } | null {
    if (!outcomeName) return null;
    
    const name = outcomeName.toLowerCase();
    
    if (marketType === 'goles') {
      if (name.includes('over') || name.includes('más')) {
        return { type: 'over', threshold: this.extractNumber(outcomeName) || 2.5 };
      }
      if (name.includes('under') || name.includes('menos')) {
        return { type: 'under', threshold: this.extractNumber(outcomeName) || 2.5 };
      }
    }
    
    if (marketType === 'resultado') {
      if (name.includes('1') || name.includes('home')) return { type: 'local' };
      if (name.includes('x') || name.includes('draw')) return { type: 'empate' };
      if (name.includes('2') || name.includes('away')) return { type: 'visitante' };
    }
    
    return null;
  }

  private extractNumber(text: string): number | null {
    const match = text.match(/(\d+\.?\d*)/);
    return match ? parseFloat(match[1]) : null;
  }
}