import { money } from "../lib/tracker";
import { personalMoney } from "../lib/money";
import Icon from "./Icon";
import "../SimpleMoney.css";

const colour = (value) => value == null || value === 0 ? "" : value < 0 ? "negative" : "positive";

export default function MoneySummary({ data, onPrice }) {
  const result = personalMoney(data);
  const { mine, earnedMyr, unsoldMyr, owedDad } = result;
  const cards = [
    { key: "earned", label: earnedMyr < 0 ? "Lost so far" : "Earned so far", amount: earnedMyr,
      detail: "Sold shares + dividends, after costs", estimated: result.earnedEstimated, className: colour(earnedMyr) },
    { key: "holding", label: "On unsold shares", amount: unsoldMyr,
      detail: "Gain or loss if sold at these prices", estimated: result.unsoldEstimated, className: colour(unsoldMyr) },
    { key: "dad", label: "I owe Dad", amount: owedDad,
      detail: "His cash used for my investments", estimated: result.owedEstimated, className: owedDad > 0 ? "dad-amount" : "positive" },
  ];
  return <section className="personal-money" aria-label="My money summary">
    <div className="money-cards">
      {cards.map((card) => <article key={card.key} className={`money-card money-card-${card.key}`}>
        <span className="money-card-label">{card.label}</span>
        <div className={`money-card-amount ${card.className}`}>
          {card.amount == null ? (
            card.key === "holding" && mine.unpriced.length ?
              <button className="missing-value" onClick={() => onPrice(mine.unpriced[0])}>Add missing price</button> :
              <span className="missing-value">Exchange rate needed</span>
          ) : <>{card.estimated && <small>About</small>}{money(card.amount)}</>}
        </div>
        <p>{card.detail}</p>
        {card.key === "holding" && unsoldMyr != null && <div className="holding-direction" aria-hidden="true">
          <Icon name="research" size={18} /><span>{unsoldMyr < 0 ? "Down" : unsoldMyr > 0 ? "Up" : "No change"}</span>
        </div>}
      </article>)}
    </div>
    <details className="money-explanation">
      <summary>How these numbers work</summary>
      <div>
        <p><strong>Earned:</strong> profit/loss from sold shares + dividends, minus recorded costs and tax.</p>
        <p><strong>Unsold:</strong> what my shares are worth now − what I paid, including buying fees. Selling fees are not included.</p>
        <p><strong>Owe Dad:</strong> how much my recorded cash has gone below zero. Sales, dividends and money I add reduce it. Share-price changes do not.</p>
        <p>Example: RM4,000 added − RM6,000 spent = RM2,000 of Dad’s cash used.</p>
        <dl><dt>Earned + unsold gain/loss</dt><dd className={colour(result.overallMyr)}>{money(result.overallMyr)}</dd></dl>
        <p className="muted-label">USD uses the latest saved exchange rate. Missing money history makes the amount owed an estimate.</p>
      </div>
    </details>
  </section>;
}
