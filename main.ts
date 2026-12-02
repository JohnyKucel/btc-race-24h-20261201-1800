import { runBars } from './vendor/makefun-bars.ts';
import type { BarsState, Batch, OrderInput } from './vendor/makefun-bars.ts';

const SYMBOL = 'CBBTC';
const LOT = 200_000_000n;
const MAX_LOTS = 5;
const BREAK_N = 60;
const TRAIL_BPS = 200n;
const DIP_N = 120;
const DIP_BPS = 50n;
const DIP_TAKE_BPS = 300n;
const NO_ENTRY_AFTER = 1420;
const MAX_SLIP = 100;
const MIN_BARS = 2;
const BPS = 10000n;

interface Lot {
  id: number;
  qty: bigint;
  entry: bigint;
  peak: bigint;
  kind: string;
  selling: boolean;
  sellId: string;
}

const closes: bigint[] = [];
const highs: bigint[] = [];
const lots: Lot[] = [];
let nextId = 1;
let smaSum = 0n;

function heldQty(state: BarsState): bigint {
  const p = state.positions.get(SYMBOL);
  return p === undefined ? 0n : p.qty;
}

function sma120(i: number): bigint | null {
  if (i < DIP_N - 1) return null;
  return smaSum / BigInt(DIP_N);
}

function breakoutHigh(i: number): bigint {
  let m = highs[i - BREAK_N];
  for (let k = i - BREAK_N + 1; k < i; k++) {
    if (highs[k] > m) m = highs[k];
  }
  return m;
}

function onBatch(state: BarsState, batch: Batch): OrderInput[] {
  for (const f of batch.fills) {
    if (f.side === 'buy' && f.client_id.startsWith('b') && f.status === 'filled') {
      const kind = f.client_id.slice(1, 2);
      const price = BigInt(f.price);
      lots.push({
        id: nextId,
        qty: BigInt(f.qty),
        entry: price,
        peak: price,
        kind,
        selling: false,
        sellId: '',
      });
      nextId += 1;
    } else if (f.side === 'sell' && f.client_id.startsWith('s')) {
      for (let k = 0; k < lots.length; k++) {
        if (lots[k].sellId === f.client_id) {
          if (f.status === 'filled') {
            lots.splice(k, 1);
          } else {
            lots[k].selling = false;
            lots[k].sellId = '';
          }
          break;
        }
      }
    }
  }

  const held = heldQty(state);
  if (held === 0n) {
    lots.length = 0;
  } else {
    let total = 0n;
    for (const lt of lots) total += lt.qty;
    while (total > held && lots.length > 0) {
      total -= lots[0].qty;
      lots.shift();
    }
  }

  let bar = null;
  for (const b of batch.bars) {
    if (b.symbol === SYMBOL) bar = b;
  }
  if (bar === null) return [];
  const close = BigInt(bar.c);
  closes.push(close);
  highs.push(BigInt(bar.h));
  const i = closes.length - 1;
  smaSum += close;
  if (i >= DIP_N) smaSum -= closes[i - DIP_N];

  if (i < MIN_BARS || state.warmingUp) return [];

  const price = close;
  const orders: OrderInput[] = [];

  if (lots.length > 0) {
    let sellQty = 0n;
    for (const lt of lots) {
      if (lt.selling) sellQty += lt.qty;
    }
    for (let k = lots.length - 1; k >= 0; k--) {
      const lt = lots[k];
      if (lt.selling) continue;
      if (price > lt.peak) lt.peak = price;
      let fire = price * BPS <= lt.peak * (BPS - TRAIL_BPS);
      if (lt.kind === 'D' && price * BPS >= lt.entry * (BPS + DIP_TAKE_BPS)) fire = true;
      if (fire) {
        if (sellQty + lt.qty > held) continue;
        lt.selling = true;
        lt.sellId = 's' + String(nextId);
        nextId += 1;
        sellQty += lt.qty;
        orders.push({ side: 'sell', symbol: SYMBOL, qty: lt.qty, max_slippage_bps: MAX_SLIP, client_id: lt.sellId });
      }
    }
    if (orders.length > 0) return orders;
  }

  if (i >= NO_ENTRY_AFTER || state.cash < LOT || lots.length >= MAX_LOTS) return [];

  const breakout = i >= BREAK_N && price > breakoutHigh(i);
  const sma = sma120(i);
  const dip = sma !== null && price * BPS <= sma * (BPS - DIP_BPS);
  if (breakout || dip) {
    const kind = breakout ? 'B' : 'D';
    const cid = 'b' + kind + String(nextId);
    nextId += 1;
    return [{ side: 'buy', symbol: SYMBOL, notional_quote_units: LOT, max_slippage_bps: MAX_SLIP, client_id: cid }];
  }
  return [];
}

await runBars({ onBatch });
