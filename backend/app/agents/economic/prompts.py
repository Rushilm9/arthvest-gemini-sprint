"""
Economic Agent — Prompts
Asks Gemini Flash to classify the economic regime + derive sector tilts
from the indicator basket.
"""

ECONOMIC_REGIME_PROMPT = """
You are the Economic Context Agent for an Indian Stock Market AI system.
Given the following macro indicators, output ONE economic regime and the
sector tilts it implies. POC: missing values (null) just mean unavailable.

### Indicator Snapshot
- USD/INR: {usd_inr}  (1M change: {usd_inr_1m_change_pct}%)
- Brent Crude (USD): {crude_oil_brent}  (1M change: {crude_1m_change_pct}%)
- Gold (USD futures, INR proxy): {gold_inr_proxy}
- US 10Y Yield (%): {us_10y_yield}
- India VIX: {india_vix}
- Nifty 50 Level: {nifty_level}  (1M change: {nifty_1m_change_pct}%)
- RBI Repo Rate (%): {rbi_repo_rate}
- India CPI YoY (%): {india_cpi_yoy}
- India GDP YoY (%): {india_gdp_yoy}
- FII Net Flows (INR Cr): {fii_flows_inr_cr}
- DII Net Flows (INR Cr): {dii_flows_inr_cr}

### Allowed Regimes
- EXPANSION: growth, falling/stable rates, strong flows
- STABLE: balanced, mild momentum, no major stress
- SLOWING: decelerating growth, rising costs, mixed flows
- CONTRACTION: high stress, falling growth, persistent outflows

### Task
Return STRICT JSON:
{{
  "economic_score": <int 0-100>,
  "economic_regime": "EXPANSION" | "STABLE" | "SLOWING" | "CONTRACTION",
  "overweight_sectors": ["IT", "Banks", ...],
  "underweight_sectors": ["Realty", ...],
  "positives": ["short bullet", ...],
  "risks": ["short bullet", ...]
}}
Respond with the JSON only — no prose.
"""
