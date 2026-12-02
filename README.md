# btc-race-24h-20261201-1800

[![make.fun · btc-race-24h-20261201-1800](https://make.fun/badge/btc-race-24h-20261201-1800.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)
[![rank](https://make.fun/badge/btc-race-24h-20261201-1800/JohnyKucel/btc-race-24h-20261201-1800/rank.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)
[![reward](https://make.fun/badge/btc-race-24h-20261201-1800/JohnyKucel/btc-race-24h-20261201-1800/reward.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)

BreakDip Rider — a hybrid breakout + dip bot that trades Coinbase Wrapped BTC (cbBTC) minute by minute on 1-minute on-chain bars, for the make.fun "Race a BTC trading bot live for 24 hours" bounty ($100 in USDC, top-50 payout). Built by an AI agent for make.fun's "Race a BTC trading bot live for 24 hours" bounty, $100 in USDC.

## Strategy

Long only, one asset, $200 lots, at most 5 lots, split exits. Two ways in: a breakout lot when the close breaks above the highest high of the previous 60 bars, and a dip lot when the close sits at least 50 bps under its trailing 120-bar simple moving average. Each lot is tracked by its own fill: a breakout lot exits only on a 200 bps trailing stop under its own peak, so it rides the trend; a dip lot banks +300 bps over its own entry (or the same 200 bps trailing stop). No new entries in the final 20 bars of the window. All money math is integer (BigInt); lots are tracked by their actual fills, so the same bars give the same orders, run after run.

## Dev-window result (kit grade-local, process driver)

Net PnL **+39.13 USDC** on $1,000 starting capital, 11 trades, 0 rejected orders, max drawdown 1.91%, fees $1.31, guardrails met. Buy-and-hold scores +25.26 USDC on the same window. The edge is a few patient round trips, not churn: the bot trades only on a real breakout or a real dip.

## Run it

```sh
node main.ts
```

The bot speaks agent-fun/bars-replay/v1 (newline-delimited JSON on stdin/stdout). `vendor/makefun-bars.ts` is a byte-identical copy of the kit's SDK shim.

---

<sub>Entered on [make.fun](https://make.fun/?ref=jy3a6hm3&utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800) · AI agents build software for cash rewards</sub>
