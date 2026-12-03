# Bitcoin (BTC/USD) — 90-Day Market Report

**Period:** 2026-09-05 to 2026-12-03 (88 trading days after cleaning)
**Source:** CoinGecko public API, daily BTC/USD prices and volumes
**Prepared from:** `clean.csv` (cleaned dataset — see data-quality section below)

## Headline insights

1. **BTC lost roughly a quarter of its value in 90 days.** It opened the period at **$79,671.26** (2026-09-05) and closed at **$58,890.49** (2026-12-03), a change of **−26.08%**. The end of the period sits essentially at the lows — this was a sustained downtrend, not a dip that recovered.
2. **The peak came early, then it was one long slide.** The period high of **$86,596.74** was set on **2026-09-22** — the same day as the best single-day gain (**+6.69%**). From that peak to the period low of **$58,817.93** (2026-11-21), the maximum drawdown was **−32.08%**.
3. **Down days outnumbered up days, but not by much** — 46 down vs 41 up out of 87 daily moves. The damage came from magnitude, not frequency: losses ground lower week after week rather than arriving in one crash. The worst single day was **2026-11-15 at −6.14%**.

## Key numbers

| Metric | Value |
|---|---|
| Period start | $79,671.26 (2026-09-05) |
| Period end | $58,890.49 (2026-12-03) |
| Total change | **−26.08%** |
| Period high | $86,596.74 (2026-09-22) |
| Period low | $58,817.93 (2026-11-21) |
| Best day | +6.69% (2026-09-22) |
| Worst day | −6.14% (2026-11-15) |
| Max drawdown | −32.08% (peak 2026-09-22 → trough 2026-11-21) |
| Up / down days | 41 / 46 |
| Average daily volume | ~$30.0 billion |

## Volatility

Daily returns had a standard deviation of **2.04%**, which annualizes to about **38.9%**. That is a moderately volatile regime for Bitcoin — most days moved within a ±2% band, with only a handful of outsized moves (the two extremes above, both around ±6–7%). Notably, the biggest up day and the biggest down day were both "trend" days rather than reversals: the +6.69% day marked the top, and the −6.14% day came mid-slide in November.

## Trend summary

Three phases are visible in the cleaned series:

- **Early September — brief strength.** BTC pushed from ~$79.7k to the $86.6k high by 2026-09-22.
- **Late September through November — steady decline.** No single capitulation day; instead a sequence of lower highs and lower lows carried price through the $70k level and into the high $50k range, bottoming at $58,817.93 on 2026-11-21.
- **Late November to December 3 — flat at the lows.** Price ended the window at $58,890.49, within 0.2% of the period low, with no meaningful bounce in the data yet.

## Data quality — errors found and fixed

The raw feed as delivered (`dirty.csv`, 94 rows) contained planted/typical export errors. The cleaning script (`clean.mjs`, Node stdlib only) detected and repaired them as follows; every fix is itemized in `cleaning-log.txt`:

| Error class | Count | Treatment |
|---|---|---|
| Mixed date formats (`DD/MM/YYYY`, `Mon D, YYYY`) | 6 | Normalized to ISO `YYYY-MM-DD` |
| Duplicate rows | 4 | Removed, first occurrence kept |
| Missing price | 2 | Rows dropped (2026-09-25, 2026-11-07) |
| Missing volume | 2 | Imputed with the dataset median volume |
| Negative volume | 2 | Sign corrected to absolute value |
| Fat-finger price (extra zero, ~10× too high) | 3 | Detected against the local ±3-day median and divided by 10 |
| Rows out of chronological order | 1 (whole file) | Sorted ascending by date |

**Row counts:** raw source 90 rows → dirty feed 94 rows (with duplicates and errors) → **clean dataset 88 rows**.

**Verification:** the cleaned prices were cross-checked against the pristine source (`raw.csv`). All 88 rows match to the cent, except the 3 fat-finger repairs, which match within $0.04 — the planted errors had rounded the ×10 values to whole dollars, so the original cents are unrecoverable. No other values were altered.

## Files

- `raw.csv` — dataset exactly as fetched from the API (90 rows)
- `dirty.csv` — the feed as "delivered", with errors planted by `make-dirty.mjs`
- `clean.mjs` — the cleaning script (Node, standard library only)
- `cleaning-log.txt` — full itemized log of every fix
- `clean.csv` — final cleaned dataset (88 rows) used for all figures above
