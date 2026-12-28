"""
Economic Agent — Tools (MCP-first)

Primary:  economic.get_full_snapshot from deployed MCP server
Fallback: direct yfinance calls (original implementation)
"""

try:
    import yfinance as yf
except ImportError:
    yf = None
from typing import Optional
from app.core.config import logger
from app.services.mcp_client import mcp_safe


def fetch_economic_indicators() -> dict:
    """
    Returns a basket of macro indicators for the Economic Agent's LLM prompt.

    Tries MCP economic.get_full_snapshot first — this gives us RBI repo rate,
    CPI, WPI, GDP, FII/DII flows, USD/INR, crude, gold, Fed rate, and fiscal
    deficit all in one parallel call.  Falls back to yfinance if MCP is
    unavailable.
    """
    result = mcp_safe("economic.get_full_snapshot")

    if result and isinstance(result, dict):
        logger.info("[green]Economic tools: using MCP economic.get_full_snapshot[/green]")
        snap = result  # already flat dict from MCP

        return {
            # MCP key → agent key mapping
            "rbi_repo_rate":       _safe(snap.get("repo_rate", {}).get("rate")),
            "india_cpi_yoy":       _safe(snap.get("cpi", {}).get("yoy_change")),
            "india_gdp_yoy":       _safe(snap.get("gdp_growth", {}).get("growth_pct")),
            "fii_flows_inr_cr":    _safe(snap.get("fii_dii", {}).get("fii_net")),
            "dii_flows_inr_cr":    _safe(snap.get("fii_dii", {}).get("dii_net")),
            "usd_inr":             _safe(snap.get("usd_inr", {}).get("rate")),
            "usd_inr_1m_change_pct": _safe(snap.get("usd_inr", {}).get("change_1m_pct")),
            "crude_oil_brent":     _safe(snap.get("crude_oil", {}).get("price")),
            "crude_1m_change_pct": _safe(snap.get("crude_oil", {}).get("change_1m_pct")),
            "gold_inr_proxy":      _safe(snap.get("gold", {}).get("price")),
            "us_10y_yield":        None,  # not in MCP snapshot; LLM handles None
            "india_vix":           None,  # fetched separately by market_pulse
            "nifty_level":         None,  # fetched separately by market_pulse
            "nifty_1m_change_pct": None,
        }

    # ── Local fallback ────────────────────────────────────────────────────────
    logger.warning("[yellow]Economic tools: MCP unavailable, falling back to yfinance[/yellow]")
    return _yfinance_fallback()


# ── Helpers ──────────────────────────────────────────────────────────────────

def _safe(val) -> Optional[float]:
    if val is None:
        return None
    try:
        import math
        f = float(val)
        return None if math.isnan(f) else round(f, 4)
    except (TypeError, ValueError):
        return None


def _last_close(ticker: str, period: str = "5d") -> Optional[float]:
    if yf is None:
        logger.warning(f"[yellow]yfinance is not installed; skipping fallback fetch for {ticker}[/yellow]")
        return None
    try:
        df = yf.download(ticker, period=period, interval="1d", progress=False)
        if df is None or df.empty:
            return None
        val = df["Close"].iloc[-1]
        if hasattr(val, "iloc"):
            val = val.iloc[0]
        return round(float(val), 4)
    except Exception as e:
        logger.warning(f"[yellow]Economic fallback: failed {ticker}: {e}[/yellow]")
        return None


def _pct_change(ticker: str, period: str = "1mo") -> Optional[float]:
    if yf is None:
        return None
    try:
        df = yf.download(ticker, period=period, interval="1d", progress=False)
        if df is None or df.empty or len(df) < 2:
            return None
        first = float(df["Close"].iloc[0].iloc[0] if hasattr(df["Close"].iloc[0], "iloc") else df["Close"].iloc[0])
        last  = float(df["Close"].iloc[-1].iloc[0] if hasattr(df["Close"].iloc[-1], "iloc") else df["Close"].iloc[-1])
        if first == 0:
            return None
        return round(((last - first) / first) * 100, 2)
    except Exception as e:
        logger.warning(f"[yellow]Economic fallback: pct_change failed {ticker}: {e}[/yellow]")
        return None


def _yfinance_fallback() -> dict:
    return {
        "usd_inr":             _last_close("INR=X"),
        "crude_oil_brent":     _last_close("BZ=F"),
        "gold_inr_proxy":      _last_close("GC=F"),
        "us_10y_yield":        _last_close("^TNX"),
        "india_vix":           _last_close("^INDIAVIX"),
        "nifty_level":         _last_close("^NSEI"),
        "nifty_1m_change_pct": _pct_change("^NSEI", "1mo"),
        "usd_inr_1m_change_pct": _pct_change("INR=X", "1mo"),
        "crude_1m_change_pct": _pct_change("BZ=F", "1mo"),
        "rbi_repo_rate":       None,
        "india_cpi_yoy":       None,
        "india_gdp_yoy":       None,
        "fii_flows_inr_cr":    None,
        "dii_flows_inr_cr":    None,
    }
