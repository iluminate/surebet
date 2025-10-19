import { BaseScraper } from './BaseScraper';
import { BetData, ScrapingResult } from '../types';

export class BetanoScraper extends BaseScraper {
  private readonly baseUrl: string = 'https://www.betano.pe/api/sport/futbol';
  private readonly leagues: string[];
  private cfuvidCookie: string;
  private additionalCookies: string;

  constructor(
    leagues: string[] = ['champions-league/champions-league/432g/'], 
    cfuvidCookie: string = 'kvHXSecLFFClchl7Hj.2rCbFvqH.uwdYUNTQP5KdhGQ-1760847820233-0.0.1.1-604800000',
    additionalCookies: string = ''
  ) {
    super('Betano');
    this.leagues = leagues;
    this.cfuvidCookie = cfuvidCookie;
    this.additionalCookies = additionalCookies;
  }

  async scrape(): Promise<ScrapingResult> {
    try {
      const bets: BetData[] = [];

      for (const league of this.leagues) {
        const leagueUrl = `${this.baseUrl}/${league}`;
        
        try {
          console.log(`🔍 Scraping Betano: ${leagueUrl}`);
          const response = await this.makeRequest(leagueUrl, {
            'User-Agent': 'PostmanRuntime/7.48.0',
            'Accept': '*/*',
            'Accept-Encoding': 'gzip, deflate, br',
            'Connection': 'keep-alive',
            'Referer': 'https://www.betano.pe/api/sport/futbol/champions-league/champions-league/432g',
            'Host': 'www.betano.pe',
            'Cookie': `_cfuvid=${this.cfuvidCookie}${this.additionalCookies ? '; ' + this.additionalCookies : ''}`
          });

          const leagueBets = this.parseApiResponse(response.data);
          bets.push(...leagueBets);
          
          console.log(`✅ Betano - ${league}: ${leagueBets.length} bets obtenidas`);

        } catch (error) {
          console.error(`❌ Error scraping league ${league}:`, error);
          continue;
        }
      }

      return this.createSuccessResult(bets);
    } catch (error) {
      return this.handleError(error, 'Betano API scraping');
    }
  }

  private parseApiResponse(apiData: any): BetData[] {
    const bets: BetData[] = [];

    try {
      const blocks = this.extractFromJson(apiData, 'data.blocks');
      if (!Array.isArray(blocks)) {
        console.log('⚠️ No se encontraron bloques en la respuesta de Betano');
        return bets;
      }

      for (const block of blocks) {
        const events = this.extractFromJson(block, 'events');
        if (!Array.isArray(events)) continue;

        for (const event of events) {
          try {
            const eventName = this.extractFromJson(event, 'name');
            if (!eventName) continue;

            const markets = this.extractFromJson(event, 'markets');
            if (!Array.isArray(markets) || markets.length === 0) continue;

            const market = markets[0];
            const marketName = this.extractFromJson(market, 'name') || 'Match Winner';

            const selections = this.extractFromJson(market, 'selections');
            if (!Array.isArray(selections)) continue;

            for (const selection of selections) {
              try {
                const outcomeName = this.extractFromJson(selection, 'name');
                const odd = this.extractFromJson(selection, 'price');

                if (!outcomeName || !odd) continue;

                try {
                  const normalizedOutcome = this.validateOutcome(outcomeName);
                  
                  const betData = this.createBetData(
                    marketName,
                    eventName,
                    normalizedOutcome,
                    odd
                  );

                  bets.push(betData);
                } catch (outcomeError) {
                  continue;
                }

              } catch (selectionError) {
                continue;
              }
            }

          } catch (eventError) {
            continue;
          }
        }
      }

    } catch (error) {
      console.error('Error parseando respuesta de Betano:', error);
    }

    return bets;
  }
}