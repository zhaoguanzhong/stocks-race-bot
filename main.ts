// Session-legs trend bot for the stocks race (agent-fun/bars-replay/v1).
//
// Idea: tokenized US stocks (xStocks) follow the US market session. They rise
// during the session (pre-market + regular hours, roughly 09:00-21:00 UTC) and
// drift down overnight. So the bot is long only during the session, in three
// legs, and flat overnight:
//   leg 1: buy 09:00 UTC, sell 13:00 UTC
//   leg 2: buy 14:00 UTC, sell 17:00 UTC
//   leg 3: buy 18:00 UTC, sell 21:00 UTC
// Each leg buys all four assets at 25% of equity each. A 1% trailing stop
// protects every leg from a reversal. No take-profit (exiting winners early
// cost money on the dev window). Buys retry for the first 30 minutes of the
// buy hour in case the market refuses one (max_slippage); sells retry for the
// whole sell hour. Deterministic: no wall clock, no network, no randomness;
// time comes only from the batch's bar timestamp.
//
// Dev window (local grade): net PnL about +$11.7, 24 trades, max drawdown ~1%.

import { runBars, type BarsState, type OrderInput } from './vendor/makefun-bars.ts';

// (buy_hour_utc, sell_hour_utc) for each leg.
const LEGS: [number, number][] = [[9, 13], [14, 17], [18, 21]];
// Trailing stop: sell when the close falls this many bps below the highest
// close since entry (100 bps = 1%).
const TRAIL_BPS = 100n;
// Max slippage vs the latest close, in bps (1%): a fill past it is refused.
const MAX_SLIP_BPS = 100;
// Buy size: 1/4 of equity per asset (four assets = fully invested).
const SIZE_NUM = 1n;
const SIZE_DEN = 4n;
// Retry a leg's buys for the first N minutes of its buy hour.
const BUY_RETRY_MIN = 30;

// Highest close seen since entry, per symbol.
const peaks = new Map<string, bigint>();

function hourMin(tMs: number): [number, number] {
  const mins = Math.floor(tMs / 60000);
  return [Math.floor(mins / 60) % 24, mins % 60];
}

await runBars({
  onBatch(state: BarsState): OrderInput[] {
    if (state.warmingUp) return [];
    const [hour, minute] = hourMin(state.t);
    const orders: OrderInput[] = [];
    const sold = new Set<string>();
    const bought = new Set<string>();

    // 1. Trailing-stop exits, any time.
    for (const [sym, held] of state.positions) {
      const close = state.close(sym);
      if (close === null) continue;
      const peak = peaks.get(sym) ?? close;
      if (close > peak) peaks.set(sym, close);
      if (close * 10000n < peaks.get(sym)! * (10000n - TRAIL_BPS)) {
        orders.push({ side: 'sell', symbol: sym, qty: held.qty, max_slippage_bps: MAX_SLIP_BPS });
        sold.add(sym);
        peaks.delete(sym);
      }
    }

    // 2. Leg sells at the sell hour (retry all hour if still held).
    for (const [, sh] of LEGS) {
      if (hour !== sh) continue;
      for (const [sym, held] of state.positions) {
        if (sold.has(sym)) continue;
        orders.push({ side: 'sell', symbol: sym, qty: held.qty, max_slippage_bps: MAX_SLIP_BPS });
        sold.add(sym);
        peaks.delete(sym);
      }
    }

    // 3. Leg buys during the first minutes of the buy hour.
    for (const [bh] of LEGS) {
      if (hour !== bh || minute >= BUY_RETRY_MIN) continue;
      for (const s of state.hello.symbols) {
        const sym = s.symbol;
        if (state.positions.has(sym) || bought.has(sym)) continue;
        const close = state.close(sym);
        if (close === null) continue;
        let spend = (state.equity * SIZE_NUM) / SIZE_DEN;
        const room = state.weightRoom(sym);
        if (spend > room) spend = room;
        if (spend > state.cash) spend = state.cash;
        if (spend < BigInt(state.hello.fees.min_notional_quote_units)) continue;
        orders.push({ side: 'buy', symbol: sym, notional_quote_units: spend, max_slippage_bps: MAX_SLIP_BPS });
        bought.add(sym);
        peaks.set(sym, close);
      }
    }
    return orders;
  },
});
