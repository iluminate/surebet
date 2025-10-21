import { BetData, SurebetResult, MarketType } from '../types';
import { groupBy, mapValues, maxBy, orderBy } from 'lodash';

export class SurebetAlgorithm {
  
  static findSurebets(allBets: BetData[]): SurebetResult[] {
    const results: SurebetResult[] = [];
    const groupedBets = this.groupBetsByEventAndMarket(allBets);
    
    for (const [eventMarketKey, bets] of groupedBets) {
      const [event, market, threshold] = eventMarketKey.split('|');
      
      const bestOdds = this.findBestOdds(bets);
      
      if (bestOdds.option1 && bestOdds.option2) {
        const arbitrageIndex = this.calculateArbitrageIndex(bestOdds.option1, bestOdds.option2);
        const surebetOdd = 1 / arbitrageIndex;
        const profitPct = ((1 - arbitrageIndex) * 100);
        const isSurebet = arbitrageIndex < 1;
        
        const { option1Name, option2Name } = this.getOptionNames(market as MarketType, threshold);
        
        results.push({
          event,
          market: market as MarketType,
          ...(threshold && threshold !== '' ? { threshold: parseFloat(threshold) } : {}),
          best_odds: {
            option1: bestOdds.option1,
            option2: bestOdds.option2
          },
          option1_name: option1Name,
          option2_name: option2Name,
          arbitrage_index: Number(arbitrageIndex.toFixed(6)),
          surebet_odd: Number(surebetOdd.toFixed(6)),
          profit_pct: Number(profitPct.toFixed(2)),
          is_surebet: isSurebet
        });
      }
    }
    
    return orderBy(results, ['profit_pct'], ['desc']);
  }
  
  private static groupBetsByEventAndMarket(bets: BetData[]): Map<string, BetData[]> {
    const grouped = new Map<string, BetData[]>();
    
    for (const bet of bets) {
      const key = `${bet.event}|${bet.market}|${bet.threshold || ''}`;
      if (!grouped.has(key)) {
        grouped.set(key, []);
      }
      grouped.get(key)!.push(bet);
    }
    
    return grouped;
  }
  
  private static findBestOdds(bets: BetData[]): {
    option1: number | null;
    option2: number | null;
  } {
    const oddsByOutcome = groupBy(bets, 'outcome');
    const outcomes = Object.keys(oddsByOutcome);
    
    if (outcomes.length !== 2) return { option1: null, option2: null };
    
    const bestOddsByOutcome = mapValues(oddsByOutcome, (bets) => 
      maxBy(bets, 'odd')?.odd || 0
    );
    
    return {
      option1: bestOddsByOutcome[outcomes[0]] || null,
      option2: bestOddsByOutcome[outcomes[1]] || null
    };
  }
  
  private static calculateArbitrageIndex(odd1: number, odd2: number): number {
    return (1 / odd1) + (1 / odd2);
  }
  
  private static getOptionNames(market: MarketType, threshold?: string): {
    option1Name: string;
    option2Name: string;
  } {
    switch (market) {
      case 'goles':
        const th = threshold || '2.5';
        return {
          option1Name: `Over ${th}`,
          option2Name: `Under ${th}`
        };
      case 'tarjetas':
        return {
          option1Name: 'Sí',
          option2Name: 'No'
        };
      case 'resultado':
        return {
          option1Name: 'Local',
          option2Name: 'Visitante'
        };
      default:
        return {
          option1Name: 'Opción 1',
          option2Name: 'Opción 2'
        };
    }
  }
  
  static calculateOptimalStakes(
    surebetResult: SurebetResult,
    totalStake: number = 100
  ): {
    option1: number;
    option2: number;
    guaranteedProfit: number;
  } {
    if (!surebetResult.is_surebet) {
      throw new Error('No es una surebet válida');
    }
    
    const { best_odds } = surebetResult;
    const arbitrageIndex = surebetResult.arbitrage_index;
    
    const stakeOption1 = (totalStake / arbitrageIndex) * (1 / best_odds.option1);
    const stakeOption2 = (totalStake / arbitrageIndex) * (1 / best_odds.option2);
    
    const guaranteedProfit = totalStake * surebetResult.profit_pct / 100;
    
    return {
      option1: Number(stakeOption1.toFixed(2)),
      option2: Number(stakeOption2.toFixed(2)),
      guaranteedProfit: Number(guaranteedProfit.toFixed(2))
    };
  }
}