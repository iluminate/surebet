import { BetData, SurebetResult } from '../types';

export class SurebetAlgorithm {
  
  static findSurebets(allBets: BetData[]): SurebetResult[] {
    const results: SurebetResult[] = [];
    
    const groupedBets = this.groupBetsByEventAndMarket(allBets);
    
    for (const [eventMarketKey, bets] of groupedBets) {
      const [event, market] = eventMarketKey.split('|');
      
      const bestOdds = this.findBestOdds(bets);
      
      if (bestOdds.local && bestOdds.empate && bestOdds.visitante) {
        const arbitrageIndex = this.calculateArbitrageIndex(
          bestOdds.local,
          bestOdds.empate,
          bestOdds.visitante
        );
        
        const surebetOdd = 1 / arbitrageIndex;
        const profitPct = ((1 - arbitrageIndex) * 100);
        const isSurebet = arbitrageIndex < 1;
        
        results.push({
          event,
          market,
          best_odds: {
            local: bestOdds.local,
            empate: bestOdds.empate,
            visitante: bestOdds.visitante
          },
          arbitrage_index: Number(arbitrageIndex.toFixed(6)),
          surebet_odd: Number(surebetOdd.toFixed(6)),
          profit_pct: Number(profitPct.toFixed(2)),
          is_surebet: isSurebet
        });
      }
    }
    
    return results.sort((a, b) => b.profit_pct - a.profit_pct);
  }
  
  private static groupBetsByEventAndMarket(bets: BetData[]): Map<string, BetData[]> {
    const grouped = new Map<string, BetData[]>();
    
    for (const bet of bets) {
      const key = `${bet.event}|${bet.market}`;
      if (!grouped.has(key)) {
        grouped.set(key, []);
      }
      grouped.get(key)!.push(bet);
    }
    
    return grouped;
  }
  
  private static findBestOdds(bets: BetData[]): {
    local: number | null;
    empate: number | null;
    visitante: number | null;
  } {
    const oddsByOutcome = {
      local: [] as number[],
      empate: [] as number[],
      visitante: [] as number[]
    };
    
    for (const bet of bets) {
      oddsByOutcome[bet.outcome].push(bet.odd);
    }
    
    return {
      local: oddsByOutcome.local.length > 0 ? Math.max(...oddsByOutcome.local) : null,
      empate: oddsByOutcome.empate.length > 0 ? Math.max(...oddsByOutcome.empate) : null,
      visitante: oddsByOutcome.visitante.length > 0 ? Math.max(...oddsByOutcome.visitante) : null
    };
  }
  
  private static calculateArbitrageIndex(
    oddLocal: number,
    oddEmpate: number,
    oddVisitante: number
  ): number {
    return (1 / oddLocal) + (1 / oddEmpate) + (1 / oddVisitante);
  }
  
  static calculateOptimalStakes(
    surebetResult: SurebetResult,
    totalStake: number = 100
  ): {
    local: number;
    empate: number;
    visitante: number;
    guaranteedProfit: number;
  } {
    if (!surebetResult.is_surebet) {
      throw new Error('No es una surebet válida');
    }
    
    const { best_odds } = surebetResult;
    const arbitrageIndex = surebetResult.arbitrage_index;
    
    const stakeLocal = (totalStake / arbitrageIndex) * (1 / best_odds.local);
    const stakeEmpate = (totalStake / arbitrageIndex) * (1 / best_odds.empate);
    const stakeVisitante = (totalStake / arbitrageIndex) * (1 / best_odds.visitante);
    
    const guaranteedProfit = totalStake * surebetResult.profit_pct / 100;
    
    return {
      local: Number(stakeLocal.toFixed(2)),
      empate: Number(stakeEmpate.toFixed(2)),
      visitante: Number(stakeVisitante.toFixed(2)),
      guaranteedProfit: Number(guaranteedProfit.toFixed(2))
    };
  }
}