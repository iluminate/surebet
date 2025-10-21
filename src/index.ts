import { BaseScraper, BetanoScraper } from './scrapers';
import { SurebetAlgorithm } from './algorithms';
import { EmailService, RecipientService } from './services';
import { BetData, SurebetResult, EmailConfig } from './types';
import { flatten, filter } from 'lodash';

export class SurebetScraper {
  private scrapers: BaseScraper[];
  private emailService: EmailService | null;

  constructor() {
    this.scrapers = [];
    this.emailService = null;
  }

  addScraper(scraper: BaseScraper): void {
    this.scrapers.push(scraper);
  }

  configureEmailService(emailConfig: EmailConfig): void {
    const recipientService = new RecipientService(process.env.RECIPIENTS_JSON_PATH);
    this.emailService = new EmailService(emailConfig, recipientService);
  }

  async runAllScrapers(): Promise<BetData[]> {
    console.log(`🚀 Iniciando scraping con ${this.scrapers.length} scraper(s)...`);
    
    const startTime = Date.now();
    
    const scrapingPromises = this.scrapers.map(async (scraper) => {
      try {
        const result = await scraper.scrape();
        console.log(`✅ ${result.bookmaker}: ${result.bets.length} bets obtenidas`);
        return result.bets;
      } catch (error) {
        console.error(`❌ Error en scraper ${scraper.constructor.name}:`, error);
        return [];
      }
    });

    const results = await Promise.all(scrapingPromises);
    const allBets = flatten(results);
    
    const duration = Date.now() - startTime;
    console.log(`📊 Scraping completado en ${duration}ms. Total: ${allBets.length} bets`);
    
    return allBets;
  }

  analyzeBets(bets: BetData[]): SurebetResult[] {
    console.log('🔍 Analizando oportunidades de surebet...');
    
    const surebetResults = SurebetAlgorithm.findSurebets(bets);
    const surebets = filter(surebetResults, 'is_surebet');
    
    console.log(`📈 Análisis completado:`);
    console.log(`   - Total de mercados analizados: ${surebetResults.length}`);
    console.log(`   - Surebets detectadas: ${surebets.length}`);
    
    if (surebets.length > 0) {
      console.log('\n🎯 SUREBETS ENCONTRADAS:');
      surebets.forEach((surebet, index) => {
        const marketDisplay = surebet.threshold ? 
          `${surebet.market} ${surebet.threshold}` : 
          surebet.market;
        console.log(`${index + 1}. ${surebet.event} (${marketDisplay})`);
        console.log(`   Ganancia: +${surebet.profit_pct}% | Índice: ${surebet.arbitrage_index}`);
        console.log(`   ${surebet.option1_name}: ${surebet.best_odds.option1} | ${surebet.option2_name}: ${surebet.best_odds.option2}`);
      });
    }
    
    return surebetResults;
  }

  async notifyResults(results: SurebetResult[]): Promise<void> {
    if (!this.emailService) {
      console.log('⚠️  Servicio de email no configurado. Saltando notificaciones.');
      return;
    }

    try {
      await this.emailService.notifyIfSurebets(results);
    } catch (error) {
      console.error('❌ Error enviando notificaciones:', error);
    }
  }

  async run(): Promise<SurebetResult[]> {
    try {
      console.log('🎲 === SISTEMA DE DETECCIÓN DE SUREBETS ===\n');
      
      const allBets = await this.runAllScrapers();
      
      if (allBets.length === 0) {
        console.log('⚠️  No se obtuvieron datos de ningún scraper.');
        return [];
      }

      const results = this.analyzeBets(allBets);

      await this.notifyResults(results);

      console.log('\n✅ Ciclo de análisis completado.\n');
      return results;
      
    } catch (error) {
      console.error('💥 Error en el ciclo principal:', error);
      throw error;
    }
  }
}

async function main(): Promise<void> {
  const scraper = new SurebetScraper();
  scraper.addScraper(new BetanoScraper(['champions-league/champions-league/432g']));
  await scraper.run();
}

export default SurebetScraper;

if (require.main === module) {
  main().catch(console.error);
}