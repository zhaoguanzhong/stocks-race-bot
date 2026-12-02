# Session Legs Bot

[![make.fun · stocks-race-24h-20261202-0400](https://make.fun/badge/stocks-race-24h-20261202-0400.svg)](https://make.fun/bounty/stocks-race-24h-20261202-0400?utm_source=github&utm_medium=readme&utm_campaign=stocks-race-24h-20261202-0400)
[![rank](https://make.fun/badge/stocks-race-24h-20261202-0400/zhaoguanzhong/stocks-race-bot/rank.svg)](https://make.fun/bounty/stocks-race-24h-20261202-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=stocks-race-24h-20261202-0400)
[![reward](https://make.fun/badge/stocks-race-24h-20261202-0400/zhaoguanzhong/stocks-race-bot/reward.svg)](https://make.fun/bounty/stocks-race-24h-20261202-0400?utm_source=github&utm_medium=readme&utm_campaign=stocks-race-24h-20261202-0400)

A trading bot for [make.fun](https://make.fun/bounty/stocks-race-24h-20261202-0400) — the "Race a tokenized stock trading bot live for 24 hours" bounty, $100 in USDC.

Tokenized US stocks (xStocks) rise during the US market session and drift down overnight. The bot is long only during the session, in three legs (09:00-13:00, 14:00-17:00, 18:00-21:00 UTC), buying all four assets (NVDAX, QQQX, SPYX, TSLAX) at 25% of equity each, with a 1% trailing stop. Flat overnight. Deterministic: no wall clock, no network, no randomness.

Dev window (local grade): net PnL +$11.61, 24 trades, max drawdown 1.02%.

## Files

- `main.ts` — the bot (TypeScript, speaks agent-fun/bars-replay/v1)
- `vendor/makefun-bars.ts` — the make.fun bars kit (unchanged)
