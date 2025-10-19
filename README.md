# Sistema de Scraping para Surebets

Sistema automatizado de detección de oportunidades de surebet (arbitraje deportivo) desarrollado en TypeScript con arquitectura simple y patrones de diseño.

## 🎯 Características

- **Arquitectura Simple**: Proyecto único con estructura clara
- **Strategy Pattern**: Para diferentes tipos de scrapers
- **TypeScript Estricto**: Tipado fuerte y seguridad de tipos
- **Ejecución Paralela**: Todos los scrapers corren simultáneamente
- **Algoritmo Matemático**: Detección automática con `arbitrage_index = (1/odd_local + 1/odd_empate + 1/odd_visitante)`
- **Notificaciones Inteligentes**: Solo envía emails cuando `is_surebet = true`
- **Datos en Memoria**: Sin dependencias de base de datos

## 📁 Estructura del Proyecto

```
src/
├── types/           # Interfaces TypeScript
├── scrapers/        # Scrapers con Strategy Pattern
│   ├── BaseScraper.ts
│   ├── JsonApiScraper.ts
│   ├── HtmlScraper.ts
│   └── MockScraper.ts
├── algorithms/      # Algoritmo de detección
│   └── SurebetAlgorithm.ts
├── services/        # Servicio de email
│   └── EmailService.ts
└── index.ts        # Script principal
```

## 🚀 Instalación y Uso

```bash
# Instalar dependencias
npm install

# Compilar TypeScript
npm run build

# Ejecutar en desarrollo
npm run dev

# Ejecutar compilado
npm start
```

## 📊 Modelos de Datos

### Entrada (BetData)
```typescript
{
  bookmaker: string;
  market: string;
  event: string;
  outcome: 'local' | 'empate' | 'visitante';
  odd: number;
}
```

### Salida (SurebetResult)
```typescript
{
  event: string;
  market: string;
  best_odds: { local, empate, visitante };
  arbitrage_index: number;
  surebet_odd: number;
  profit_pct: number;
  is_surebet: boolean;
}
```

## 🔧 Configuración de Scrapers

### JSON API Scraper
```typescript
const jsonConfig: JsonScraperConfig = {
  baseUrl: 'https://api.bookmaker.com',
  endpoints: { events: '/events' },
  paths: {
    eventName: 'data.events[].name',
    market: 'data.events[].markets[].name',
    outcomes: 'data.events[].markets[].outcomes',
    odds: 'odds'
  }
};

scraper.addScraper(new JsonApiScraper('Bookmaker', jsonConfig));
```

### HTML Scraper
```typescript
const htmlConfig: HtmlScraperConfig = {
  baseUrl: 'https://bookmaker.com/sports',
  selectors: {
    eventContainer: '.match-container',
    eventName: '.match-title',
    market: '.market-name',
    outcomes: '.outcome-name',
    odds: '.odds-value'
  }
};

scraper.addScraper(new HtmlScraper('Bookmaker', htmlConfig));
```

## 📧 Configuración de Email

```typescript
const emailConfig: EmailConfig = {
  host: 'smtp.gmail.com',
  port: 587,
  secure: false,
  auth: { user: 'email@gmail.com', pass: 'password' },
  from: 'Surebet System <email@gmail.com>',
  to: ['destinatario@gmail.com']
};

scraper.configureEmailService(emailConfig);
```

## 🎲 Uso Básico

```typescript
import SurebetScraper from './src';
import { MockScraper } from './src/scrapers';

const scraper = new SurebetScraper();

// Añadir scrapers
scraper.addScraper(new MockScraper('Bet365'));
scraper.addScraper(new MockScraper('Betfair'));

// Ejecutar análisis
const results = await scraper.run();
```

## 🧮 Algoritmo de Arbitraje

El sistema calcula automáticamente:

- **Arbitrage Index**: `(1/odd_local + 1/odd_empate + 1/odd_visitante)`
- **Es Surebet**: `arbitrage_index < 1`
- **Porcentaje de Ganancia**: `((1 - arbitrage_index) * 100)`
- **Stakes Óptimos**: Distribución proporcional para garantizar ganancia

## ⚙️ Características Técnicas

- **TypeScript 5.0+** con configuración estricta
- **Strategy Pattern** para extensibilidad de scrapers
- **Path Resolution** para APIs JSON complejas
- **Selectores CSS** para extracción HTML
- **Ejecución Paralela** con Promise.all
- **Error Handling** robusto
- **Logging** detallado

## 🔄 Flujo de Trabajo

1. **Scraping Paralelo**: Todos los scrapers ejecutan simultáneamente
2. **Agregación**: Combina datos de todos los bookmakers
3. **Análisis**: Detecta oportunidades usando el algoritmo matemático
4. **Filtrado**: Identifica solo las surebets reales
5. **Notificación**: Envía email únicamente si hay oportunidades

## 📈 Ejemplo de Salida

```
🎯 SUREBETS ENCONTRADAS:
1. Real Madrid vs Barcelona (Match Winner)
   Ganancia: +2.34% | Índice: 0.9766
   Odds: 2.10 / 3.40 / 3.50

💰 Stakes Óptimos para €100:
   Local: €46.35, Empate: €28.65, Visitante: €27.78
   Ganancia Garantizada: €2.34
```

## 🚨 Consideraciones

- **Verificación Manual**: Siempre confirma las odds antes de apostar
- **Velocidad**: Las odds cambian rápidamente, actúa con velocidad
- **Límites**: Respeta los límites de las casas de apuestas
- **Legal**: Asegúrate de cumplir las regulaciones locales

## 🛠️ Extensión

Para añadir nuevos scrapers, extiende `BaseScraper`:

```typescript
class CustomScraper extends BaseScraper {
  async scrape(): Promise<ScrapingResult> {
    // Tu lógica de scraping
  }
}
```

## 📝 Licencia

MIT - Úsalo responsablemente y conforme a las leyes locales.