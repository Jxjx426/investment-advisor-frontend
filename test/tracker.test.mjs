import { test } from "node:test";
import assert from "node:assert/strict";
import {
  parseBulk,
  exportHistory,
  summarize,
  BULK_TEMPLATE,
} from "../src/lib/tracker.js";
const owners = [
  { id: 1, owner_key: "mine" },
  { id: 2, owner_key: "father" },
];
test("bulk parser supports quoted commas, CRLF, BOM, TSV, fractions and leading-zero Bursa codes", () => {
  const rows = parseBulk(
    '\uFEFFowner,date,type,market,symbol,currency,quantity,price,fee,notes\r\nfather,2026-01-01,BUY,MY,0097,MYR,0.1,2,1,"a note, with commas"',
    owners,
  );
  assert.equal(rows[0].symbol, "0097");
  assert.equal(rows[0].notes, "a note, with commas");
  assert.equal(rows[0].owner_id, 2);
  assert.equal(
    parseBulk(
      "owner\tdate\ttype\tcurrency\tfee\tamount\nmine\t2026-01-01\tDEPOSIT\tMYR\t0\t500",
      owners,
    )[0].amount,
    "500",
  );
  assert.equal(parseBulk(BULK_TEMPLATE, owners).length, 2);
});
test("invalid rows are rejected before submission", () => {
  for (const input of [
    "",
    "owner,date,type,currency,fee\nunknown,2026-01-01,BUY,USD,1",
    "owner,date,type,currency,fee\nmine,2026-01-01,BUY,USD",
    'owner,date,type,currency,fee\nmine,2026-01-01,BUY,USD,"oops',
    "owner,date,type,currency,fee,unexpected\nmine,2026-01-01,BUY,USD,0,x",
  ])
    assert.throws(() => parseBulk(input, owners));
});
test("export round-trips records and protects spreadsheet formulas in notes", () => {
  const history = [
    {
      owner_id: 1,
      occurred_on: "2026-01-01",
      kind: "BUY",
      market: "US",
      symbol: "AAPL",
      currency: "USD",
      quantity: "0.1",
      price: "100",
      fee: "1",
      amount: "0",
      fx_rate: null,
      sequence: 0,
      notes: '=HYPERLINK("bad")',
    },
  ];
  const csv = exportHistory(history, owners);
  assert.ok(csv.includes("'=HYPERLINK"));
  assert.equal(parseBulk(csv, owners)[0].quantity, "0.1");
});
test("combined totals keep unknown prices unknown and estimate cash at current FX", () => {
  const data = {
    owners,
    positions: [
      {
        owner_id: 1,
        currency: "USD",
        quantity: "1",
        cost: "100",
        current_value: null,
        quote: { status: "unavailable" },
      },
    ],
    accounts: [
      {
        owner_id: 1,
        currency: "MYR",
        balance: "500",
        contributions: "500",
        contributions_myr: "500",
        realized: "0",
        dividends: "0",
      },
      {
        owner_id: 1,
        currency: "USD",
        balance: "-100",
        contributions: "0",
        contributions_myr: "0",
        realized: "0",
        dividends: "0",
      },
    ],
    transactions: [],
    fx: { price: "4.5", status: "available" },
  };
  const result = summarize(data, "combined");
  assert.equal(result.cash, 50);
  assert.equal(result.value, null);
  assert.equal(result.equity, null);
  assert.equal(result.estimated, true);
  assert.equal(summarize(data, "father").equity, 0);
});

test("Bursa quote recovery restores total and native P/L without changing cash or the other owner", () => {
  const missing = { owner_id: 1, market: "MY", symbol: "1155", currency: "MYR", quantity: "200", cost: "2002", current_value: null, quote: { status: "unavailable" } };
  const data = {
    phase: 2, owners, positions: [missing,
      { ...missing, owner_id: 2, symbol: "0097", quantity: "100", current_value: "1000", cost: "900", quote: {status:"available"} },
      { owner_id: 1, market: "US", symbol: "AAPL", currency: "USD", quantity: "1", cost: "100", current_value: "120", quote: {status:"available"} }],
    accounts: [{owner_id:1,currency:"MYR",balance:"998",contributions:"3000",contributions_myr:"3000"}, {owner_id:1,currency:"USD",balance:"-100",contributions:"0",contributions_myr:"0"}],
    transactions: [], fx: {price:"4.1",status:"available"},
  };
  const before = summarize(data,"mine");
  assert.equal(before.equity,null); assert.equal(before.totals.MYR.unrealized,null);
  assert.deepEqual(before.unpriced.map(p=>p.symbol),["1155"]); assert.equal(before.missingFx,false);
  data.positions[0] = {...missing,current_value:"2020",quote:{status:"stale",source:"Yahoo Finance (delayed)"}};
  const after = summarize(data,"mine");
  assert.equal(after.totals.MYR.unrealized,18); assert.equal(after.totals.USD.unrealized,20);
  assert.equal(after.equity,3100); assert.equal(after.cash,before.cash);
  assert.equal(after.incomplete,false); assert.equal(after.stale,true); assert.deepEqual(after.unpriced,[]);
  assert.equal(summarize(data,"father").equity,1000);
  data.fx=null;
  const noFx=summarize(data,"mine");
  assert.equal(noFx.equity,null); assert.equal(noFx.missingFx,true);
  assert.equal(noFx.totals.MYR.unrealized,18); assert.equal(noFx.totals.USD.unrealized,20);
});
