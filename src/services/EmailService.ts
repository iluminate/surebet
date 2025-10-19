import * as nodemailer from 'nodemailer';
import { EmailConfig, SurebetResult } from '../types';
import { SurebetAlgorithm } from '../algorithms';

export class EmailService {
  private transporter: nodemailer.Transporter;
  private config: EmailConfig;

  constructor(config: EmailConfig) {
    this.config = config;
    this.transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: config.auth
    });
  }

  async notifyIfSurebets(results: SurebetResult[]): Promise<void> {
    const surebets = results.filter(result => result.is_surebet);
    
    if (surebets.length === 0) {
      console.log('No se detectaron surebets. No se enviará notificación.');
      return;
    }

    try {
      const subject = `🎯 ${surebets.length} Surebet${surebets.length > 1 ? 's' : ''} Detectada${surebets.length > 1 ? 's' : ''}!`;
      const htmlContent = this.generateEmailContent(surebets);
      
      const mailOptions = {
        from: this.config.from,
        to: this.config.to,
        subject,
        html: htmlContent
      };

      await this.transporter.sendMail(mailOptions);
      console.log(`✅ Notificación enviada: ${surebets.length} surebet(s) detectada(s)`);
    } catch (error) {
      console.error('❌ Error enviando notificación:', error);
      throw error;
    }
  }

  private generateEmailContent(surebets: SurebetResult[]): string {
    const timestamp = new Date().toLocaleString('es-ES');
    
    let html = `
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; margin: 20px; background-color: #f5f5f5; }
        .container { background-color: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
        .header { background-color: #28a745; color: white; padding: 15px; border-radius: 5px; text-align: center; margin-bottom: 20px; }
        .surebet { border: 2px solid #28a745; margin: 15px 0; padding: 15px; border-radius: 8px; background-color: #f8fff9; }
        .event-name { font-size: 18px; font-weight: bold; color: #155724; margin-bottom: 10px; }
        .market { color: #6c757d; font-size: 14px; margin-bottom: 10px; }
        .odds-table { width: 100%; border-collapse: collapse; margin: 10px 0; }
        .odds-table th, .odds-table td { border: 1px solid #dee2e6; padding: 8px; text-align: center; }
        .odds-table th { background-color: #e9ecef; font-weight: bold; }
        .profit { background-color: #d4edda; color: #155724; padding: 8px; border-radius: 4px; font-weight: bold; text-align: center; margin: 10px 0; }
        .stakes { background-color: #e2e3e5; padding: 10px; border-radius: 4px; margin-top: 10px; }
        .footer { text-align: center; color: #6c757d; font-size: 12px; margin-top: 20px; border-top: 1px solid #dee2e6; padding-top: 15px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>🎯 Surebets Detectadas</h1>
          <p>Oportunidades de arbitraje encontradas - ${timestamp}</p>
        </div>
    `;

    surebets.forEach((surebet, index) => {
      const stakes = SurebetAlgorithm.calculateOptimalStakes(surebet, 100);
      
      html += `
        <div class="surebet">
          <div class="event-name">${index + 1}. ${surebet.event}</div>
          <div class="market">Mercado: ${surebet.market}</div>
          
          <table class="odds-table">
            <tr>
              <th>Resultado</th>
              <th>Mejor Odd</th>
              <th>Stake Óptimo (€100)</th>
            </tr>
            <tr>
              <td>Local</td>
              <td>${surebet.best_odds.local.toFixed(2)}</td>
              <td>€${stakes.local}</td>
            </tr>
            <tr>
              <td>Empate</td>
              <td>${surebet.best_odds.empate.toFixed(2)}</td>
              <td>€${stakes.empate}</td>
            </tr>
            <tr>
              <td>Visitante</td>
              <td>${surebet.best_odds.visitante.toFixed(2)}</td>
              <td>€${stakes.visitante}</td>
            </tr>
          </table>
          
          <div class="profit">
            💰 Ganancia Garantizada: +${surebet.profit_pct}% (€${stakes.guaranteedProfit})
          </div>
          
          <div class="stakes">
            <strong>Índice de Arbitraje:</strong> ${surebet.arbitrage_index}<br>
            <strong>Odd de Surebet:</strong> ${surebet.surebet_odd}
          </div>
        </div>
      `;
    });

    html += `
        <div class="footer">
          <p>⚠️ <strong>Recordatorio:</strong> Verifica siempre las odds en tiempo real antes de apostar.</p>
          <p>Sistema de detección de Surebets - Automatizado</p>
        </div>
      </div>
    </body>
    </html>
    `;

    return html;
  }

  async testConnection(): Promise<boolean> {
    try {
      await this.transporter.verify();
      console.log('✅ Conexión de email verificada correctamente');
      return true;
    } catch (error) {
      console.error('❌ Error en la configuración de email:', error);
      return false;
    }
  }
}