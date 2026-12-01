# Investment Tracker — Frontend

> A personal portfolio dashboard for US and Malaysian stocks, with separate owner views, cash tracking and stock research.

[Live app](https://investment-advisor-frontend-one.vercel.app/) · [Backend repository](https://github.com/Jxjx426/investment-advisor-backend)

## Product Showcase

### Your portfolio, at a glance

Three personal figures show earnings from sales and dividends, gains/losses on unsold shares, and Dad’s cash used. Switch Mine/Dad/All below them to explore each person’s stocks.

![Investment Tracker demo dashboard showing earned money, unsold-share losses and Dad’s cash used](docs/screenshots/dashboard.jpg)

<details>
<summary>Explore transaction management</summary>

### Keep the history behind every holding

Review trades, correct records, inspect audit history, or import and export transactions.

![Investment Tracker demo trade history showing purchases, a partial sale and transaction actions](docs/screenshots/trades.jpg)

</details>

*Screenshots use the isolated local demo with fictional records and sample prices. The live app requires a private account.*

## Key Features

- **My money:** plain-language earnings, unsold-share gains/losses and the amount of Dad’s cash used. Share prices change investment results, not the amount borrowed.
- **Stocks:** allocation donut, gain/loss bars, sold-stock history and independent owner views.
- **Transactions:** buys, sells, dividends, fees, taxes, currency exchanges, owner transfers, splits and opening balances.
- **History:** one page for buys, sells, dividends and every money movement, with share details, sale gains/losses, import/export, cash calculation and **Check Moomoo**.
- **Research:** daily price charts, headlines, keyword-based headline tone and on-demand Gemini summaries.
- **Records:** reviewed CSV/TSV/JSON imports, CSV exports, account records download and correction history.

## System Architecture

```mermaid
flowchart LR
    User[Browser] --> UI["React + Recharts<br/>Vercel"]
    UI -->|"/api · JWT"| API["Express API<br/>Render"]
    API --> DB[("PostgreSQL<br/>Supabase")]
    API --> Market["Finnhub / Twelve Data / Yahoo Finance"]
    API --> AI[Google Gemini]
```

The backend owns ledger calculations and record storage. The frontend displays API results and keeps the sign-in token in browser localStorage. Database credentials and provider keys stay on the server. Vite proxies `/api` locally; Vercel forwards the same path to Render in production.

## Technology Stack

| Technology | Purpose |
|---|---|
| React 19 | Application UI and state |
| Vite 8 | Development server and production build |
| Recharts 3 | Portfolio and price charts |
| CSS | Responsive desktop and mobile layouts |
| Node.js 24 + npm | Tooling and tests |

## Run Locally

Start the [backend demo](https://github.com/Jxjx426/investment-advisor-backend#run-locally) on port `3000`, then:

```bash
git clone https://github.com/Jxjx426/investment-advisor-frontend.git
cd investment-advisor-frontend
npm ci
npm run dev -- --host 127.0.0.1
```

Open [127.0.0.1:5173](http://127.0.0.1:5173). Demo sign-in: `demo@local.test` / `local-preview-only`. The disposable demo includes sample holdings and prices; live Research needs a configured backend with provider keys.

No frontend environment variables are required for the default setup. To use a different API, set `VITE_API_BASE_URL` before building; see [.env.example](.env.example). Never put secrets in a `VITE_*` variable.

## Project Structure

```text
src/
├── App.jsx              # Navigation, owner selection and portfolio views
├── api.js               # API requests and session handling
├── components/          # Charts, research, editors and reconciliation
├── lib/                 # Personal money calculations, import/export and chart data
└── pages/               # Sign-in and earlier page components
docs/screenshots/        # README demo captures
vercel.json              # Production routing and security headers
```

## Checks & Deployment

```bash
npm test
npm run build
```

GitHub Actions runs tests and a production build. Vercel deploys `main`, builds with `npm run build` and serves `dist`. See the [deployment guide](https://github.com/Jxjx426/investment-advisor-backend/blob/main/DEPLOYMENT.md).

Dad’s cash used is the shortfall in the signed-in account’s **Mine** cash balance after combining MYR and USD. Sales, dividends and new money reduce it; unsold gains/losses do not. It is an estimate when funding or exchange history is incomplete.

Prices can be delayed or unavailable. Bursa quotes and USD/MYR use a delayed Yahoo Finance fallback when the primary source fails; remaining unpriced holdings appear under **Prices needed** with direct price-entry buttons. Bursa research/history still depends on the provider plan. Missing historical exchange records remain estimates. AI summaries describe headlines and are not investment advice.
