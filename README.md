# Investment Tracker — Frontend

> A personal portfolio dashboard for US and Malaysian stocks, with separate owner views, cash tracking and stock research.

[Live app](https://investment-advisor-frontend-one.vercel.app/) · [Backend repository](https://github.com/Jxjx426/investment-advisor-backend)

## Product Showcase

### Your portfolio, at a glance

Switch between Mine, Dad and All to see holdings, allocation and fee-aware profit/loss.

![Investment Tracker demo dashboard with portfolio totals, an allocation donut and profit/loss chart](docs/screenshots/dashboard.jpg)

<details>
<summary>Explore transaction management</summary>

### Keep the history behind every holding

Review trades, correct records, inspect audit history, or import and export transactions.

![Investment Tracker demo trade history showing purchases, a partial sale and transaction actions](docs/screenshots/trades.jpg)

</details>

*Screenshots use the isolated local demo with fictional records and sample prices. The live app requires a private account.*

## Key Features

- **Portfolio:** allocation donut, profit/loss bars, open and closed holdings, and independent owner views.
- **Transactions:** buys, sells, dividends, fees, taxes, currency exchanges, owner transfers, splits and opening balances.
- **Cash:** separate MYR/USD ledgers and manual reconciliation against brokerage balances.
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
├── lib/                 # Display helpers, import/export and chart data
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

Prices can be delayed or unavailable. Bursa quotes and USD/MYR use a delayed Yahoo Finance fallback when the primary source fails; remaining unpriced holdings appear under **Prices needed** with direct price-entry buttons. Bursa research/history still depends on the provider plan. Missing historical exchange records remain estimates. AI summaries describe headlines and are not investment advice.
