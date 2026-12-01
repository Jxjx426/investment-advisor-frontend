import { money } from "../lib/tracker";
import { cashBreakdown } from "../lib/money";

export default function CashDetails({ data, owner }) {
  return <details className="cash-calculation">
    <summary>Cash calculation</summary>
    <p>From saved money entries. Missing entries can change these balances.</p>
    <div className="cash-grid">
      {cashBreakdown(data, owner).map(({ currency, balance, rows }) => <section key={currency} className="cash-panel">
        <h2>{currency}</h2>
        <dl>{rows.map((row) => <div key={row.kind}><dt>{row.label}</dt><dd>{money(row.amount, currency)}</dd></div>)}</dl>
        <div className="cash-calculation-total"><span>Cash from saved entries</span><strong>{money(balance, currency)}</strong></div>
      </section>)}
    </div>
  </details>;
}
