import { BaseScraper, BetanoScraper } from './scrapers';
import { SurebetAlgorithm } from './algorithms';
import { EmailService } from './services';
import { BetData, SurebetResult, EmailConfig } from './types';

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
    this.emailService = new EmailService(emailConfig);
  }

  /**
   * Ejecuta todos los scrapers en paralelo
   */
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
    const allBets = results.flat();
    
    const duration = Date.now() - startTime;
    console.log(`📊 Scraping completado en ${duration}ms. Total: ${allBets.length} bets`);
    
    return allBets;
  }

  analyzeBets(bets: BetData[]): SurebetResult[] {
    console.log('🔍 Analizando oportunidades de surebet...');
    
    const surebetResults = SurebetAlgorithm.findSurebets(bets);
    const surebets = surebetResults.filter(result => result.is_surebet);
    
    console.log(`📈 Análisis completado:`);
    console.log(`   - Total de mercados analizados: ${surebetResults.length}`);
    console.log(`   - Surebets detectadas: ${surebets.length}`);
    
    if (surebets.length > 0) {
      console.log('\n🎯 SUREBETS ENCONTRADAS:');
      surebets.forEach((surebet, index) => {
        console.log(`${index + 1}. ${surebet.event} (${surebet.market})`);
        console.log(`   Ganancia: +${surebet.profit_pct}% | Índice: ${surebet.arbitrage_index}`);
        console.log(`   Odds: ${surebet.best_odds.local} / ${surebet.best_odds.empate} / ${surebet.best_odds.visitante}`);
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
      
      // 1. Ejecutar scrapers en paralelo
      const allBets = await this.runAllScrapers();
      
      if (allBets.length === 0) {
        console.log('⚠️  No se obtuvieron datos de ningún scraper.');
        return [];
      }

      // 2. Analizar bets para encontrar surebets
      const results = this.analyzeBets(allBets);

      // 3. Notificar si hay surebets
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

  // const emailConfig: EmailConfig = {
  //   host: 'smtp.gmail.com',
  //   port: 587,
  //   secure: false,
  //   auth: {
  //     user: 'tu-email@gmail.com',
  //     pass: 'tu-password'
  //   },
  //   from: 'Surebet System <tu-email@gmail.com>',
  // };
  // scraper.configureEmailService(emailConfig);

  await scraper.run();
}

export default SurebetScraper;

if (require.main === module) {
  main().catch(console.error);
}