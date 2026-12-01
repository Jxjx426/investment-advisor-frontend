import { summarize, visibleLegs } from "./tracker.js";

const number = (value) => Number(value ?? 0);
const pair = () => ({ MYR: 0, USD: 0 });

export function inRinggit(amounts, fx) {
  if (amounts.MYR == null || amounts.USD == null) return null;
  if (amounts.USD === 0) return amounts.MYR;
  const rate = Number(fx?.price);
  return Number.isFinite(rate) && rate > 0
    ? amounts.MYR + amounts.USD * rate
    : null;
}

export function personalMoney(data) {
  const mine = summarize(data, "mine");
  const mineId = data.owners.find((owner) => owner.owner_key === "mine")?.id;
  const earned = pair();
  const unsold = pair();
  for (const currency of ["MYR", "USD"]) {
    earned[currency] = mine.totals[currency].realized + mine.totals[currency].dividends;
    unsold[currency] = mine.totals[currency].unrealized;
  }
  for (const row of mine.transactions) {
    // Incoming transfers do not make the recipient pay the sender's fee.
    if (row.owner_id !== mineId) continue;
    if (row.kind === "TAX") earned[row.currency] -= number(row.amount);
    // Trading fees are already in share cost/proceeds; dividend fees and
    // withholding are already in the net dividend. Do not deduct them twice.
    if (["DEPOSIT", "WITHDRAWAL", "FX", "TRANSFER"].includes(row.kind)) {
      earned[row.currency] -= number(row.fee);
    }
  }
  const earnedMyr = inRinggit(earned, data.fx);
  const unsoldMyr = inRinggit(unsold, data.fx);
  return {
    mine, earned, unsold, earnedMyr, unsoldMyr,
    overallMyr: earnedMyr == null || unsoldMyr == null ? null : earnedMyr + unsoldMyr,
    // Only money movements affect the shared-account shortfall. A rise or
    // fall in share prices is not a new borrowing or a repayment.
    owedDad: mine.cash == null ? null : Math.max(0, -mine.cash),
    earnedEstimated: earned.USD !== 0,
    unsoldEstimated: unsold.USD !== 0 || mine.stale,
    owedEstimated: mine.estimated || mine.totals.USD.cash !== 0,
  };
}

const FLOW_LABELS = {
  DEPOSIT: "Money added", WITHDRAWAL: "Money taken out",
  BUY: "Bought shares", SELL: "Sold shares", DIVIDEND: "Dividends received",
  FX: "Changed currency", TRANSFER: "Moved between us",
  TAX: "Tax paid", OPENING_CASH: "Starting cash",
};

export function cashBreakdown(data, owner) {
  const summary = summarize(data, owner);
  const ids = new Set(data.owners.filter((item) => owner === "combined" || item.owner_key === owner).map((item) => item.id));
  return ["MYR", "USD"].map((currency) => {
    const flows = new Map();
    for (const row of summary.transactions) {
      if (!FLOW_LABELS[row.kind]) continue;
      for (const leg of visibleLegs(row)) {
        if (!ids.has(leg.owner_id) || leg.currency !== currency) continue;
        flows.set(row.kind, (flows.get(row.kind) || 0) + number(leg.cash_change));
      }
    }
    if (currency === "MYR") {
      const adjustment = (data.funding_snapshots || [])
        .filter((row) => ids.has(row.owner_id) && row.applied && row.cash_applied)
        .reduce((sum, row) => sum + number(row.adjustment_myr), 0);
      if (adjustment) flows.set("DEPOSIT", (flows.get("DEPOSIT") || 0) + adjustment);
    }
    return {
      currency, balance: summary.totals[currency].cash,
      rows: [...flows].map(([kind, amount]) => ({ kind, label: FLOW_LABELS[kind], amount })),
    };
  });
}
