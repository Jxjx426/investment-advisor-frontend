import { test } from "node:test";
import assert from "node:assert/strict";
import { personalMoney, cashBreakdown } from "../src/lib/money.js";

const owners = [{ id: 1, owner_key: "mine" }, { id: 2, owner_key: "father" }];
function example() {
  return {
    phase: 2, owners, transactions: [], funding_snapshots: [], fx: null,
    accounts: [
      { owner_id: 1, currency: "MYR", balance: "-2000", contributions: "4000", contributions_myr: "4000", realized: "0", dividends: "0" },
      { owner_id: 2, currency: "MYR", balance: "10000", contributions: "10000", contributions_myr: "10000", realized: "500", dividends: "100" },
    ],
    positions: [{ owner_id: 1, market: "MY", symbol: "1155", currency: "MYR", quantity: "60", cost: "6000", current_value: "6600", quote: { status: "available" } }],
  };
}

test("RM4,000 funding and RM6,000 spending means RM2,000 owed to Dad; share price changes do not change it", () => {
  const data = example();
  const up = personalMoney(data);
  assert.equal(up.owedDad, 2000); assert.equal(up.earnedMyr, 0);
  assert.equal(up.unsoldMyr, 600); assert.equal(up.overallMyr, 600);
  data.positions[0].current_value = "5400";
  const down = personalMoney(data);
  assert.equal(down.owedDad, 2000); assert.equal(down.unsoldMyr, -600);
  assert.equal(down.earnedMyr, 0); assert.equal(down.overallMyr, -600);
});

test("dividends, sale proceeds and new money reduce borrowing; returned sale principal is not profit", () => {
  const data = example();
  data.accounts[0].balance = "-1900"; data.accounts[0].dividends = "100";
  assert.equal(personalMoney(data).owedDad, 1900); assert.equal(personalMoney(data).earnedMyr, 100);
  data.accounts[0].balance = "0"; data.positions[0].quantity = "41";
  data.positions[0].cost = "4100"; data.positions[0].current_value = "4100";
  const soldAtCost = personalMoney(data);
  assert.equal(soldAtCost.owedDad, 0); assert.equal(soldAtCost.earnedMyr, 100);
  data.accounts[0].balance = "2000"; data.accounts[0].contributions = "6000";
  assert.equal(personalMoney(data).owedDad, 0); assert.equal(personalMoney(data).earnedMyr, 100);
});

test("net dividends and trade fees are not deducted twice; tax payments and other fees count once for their payer", () => {
  const data = example();
  data.fx = { price: "4", status: "available" };
  data.accounts[0].realized = "-10"; data.accounts[0].dividends = "62";
  data.accounts.push({ owner_id: 1, currency: "USD", balance: "0", contributions: "0", contributions_myr: "0", realized: "50", dividends: "8" });
  data.transactions = [
    { owner_id: 1, kind: "BUY", currency: "USD", fee: "2" },
    { owner_id: 1, kind: "SELL", currency: "USD", fee: "3" },
    { owner_id: 1, kind: "DIVIDEND", currency: "USD", amount: "10", tax: "1", fee: "1" },
    { owner_id: 1, kind: "TAX", currency: "USD", amount: "2", fee: "0" },
    { owner_id: 1, kind: "FX", currency: "USD", fee: "1" },
    { owner_id: 1, kind: "DEPOSIT", currency: "MYR", fee: "2" },
    { owner_id: 2, counterparty_owner_id: 1, kind: "TRANSFER", currency: "USD", fee: "5" },
  ];
  const result = personalMoney(data);
  assert.deepEqual(result.earned, { MYR: 50, USD: 55 });
  assert.equal(result.earnedMyr, 270); assert.equal(result.earnedEstimated, true);
});

test("negative USD cash is offset against MYR cash before identifying borrowing; missing FX remains unknown", () => {
  const data = example();
  data.accounts[0].balance = "4000";
  data.accounts.push({ owner_id: 1, currency: "USD", balance: "-1000", contributions_myr: "0" });
  data.fx = { price: "4", status: "available" };
  assert.equal(personalMoney(data).owedDad, 0);
  data.fx.price = "4.5";
  assert.equal(personalMoney(data).owedDad, 500); assert.equal(personalMoney(data).owedEstimated, true);
  data.fx = null;
  assert.equal(personalMoney(data).owedDad, null);
});

test("unpriced stocks only hide the unsold result; earned money and borrowing remain available and owner-isolated", () => {
  const data = example();
  data.accounts[0].realized = "30";
  data.positions[0].current_value = null; data.positions[0].quote.status = "unavailable";
  const result = personalMoney(data);
  assert.equal(result.earnedMyr, 30); assert.equal(result.owedDad, 2000);
  assert.equal(result.unsoldMyr, null); assert.equal(result.overallMyr, null);
  data.positions.push({ ...data.positions[0], owner_id: 2, symbol: "0097", current_value: "100000" });
  assert.equal(personalMoney(data).owedDad, 2000); assert.equal(personalMoney(data).earnedMyr, 30);
});

test("cash explanation includes share trades, exchanges, taxes and funding adjustments and sums to saved balances", () => {
  const leg = (owner_id, currency, cash_change) => ({ owner_id, currency, cash_change: String(cash_change) });
  const rows = [
    { owner_id: 1, kind: "DEPOSIT", cash_legs: [leg(1, "MYR", 499)] },
    { owner_id: 1, kind: "BUY", cash_legs: [leg(1, "MYR", -3002)] },
    { owner_id: 1, kind: "SELL", cash_legs: [leg(1, "MYR", 399)] },
    { owner_id: 1, kind: "DIVIDEND", cash_legs: [leg(1, "MYR", 17)] },
    { owner_id: 1, kind: "FX", cash_legs: [leg(1, "MYR", -1002), leg(1, "USD", 250)] },
    { owner_id: 2, counterparty_owner_id: 1, kind: "TRANSFER", cash_legs: [leg(2, "MYR", -101), leg(1, "MYR", 100)] },
    { owner_id: 1, kind: "TAX", cash_legs: [leg(1, "MYR", -5)] },
    { owner_id: 1, kind: "WITHDRAWAL", cash_legs: [leg(1, "MYR", -50)] },
    { owner_id: 2, kind: "DEPOSIT", cash_legs: [leg(2, "MYR", 10000)] },
  ];
  const data = { phase: 2, owners, positions: [], transactions: rows, fx: { price: "4" },
    funding_snapshots: [{ owner_id: 1, applied: true, cash_applied: true, adjustment_myr: "5500" }],
    accounts: [{owner_id:1,currency:"MYR",balance:"2456",contributions_myr:"6000"}, {owner_id:1,currency:"USD",balance:"250",contributions_myr:"0"}, {owner_id:2,currency:"MYR",balance:"9899",contributions_myr:"10000"}],
  };
  for (const owner of ["mine", "father", "combined"]) {
    for (const item of cashBreakdown(data, owner)) {
      assert.equal(item.rows.reduce((sum, row) => sum + row.amount, 0), item.balance);
    }
  }
  const myr = cashBreakdown(data, "mine")[0];
  assert.equal(myr.rows.find(row => row.kind === "BUY").amount, -3002);
  assert.equal(myr.rows.find(row => row.kind === "DEPOSIT").amount, 5999);
  assert.equal(myr.rows.find(row => row.kind === "TRANSFER").amount, 100);
});
