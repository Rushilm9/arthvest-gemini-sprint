"""
Market Dashboard Route
GET /market/dashboard — indices, top movers, multi-category news
Cached: indices 60s, news 300s
"""
import time
import threading
try:
    import feedparser
    _FEEDPARSER_AVAILABLE = True
except ImportError:
    feedparser = None
    _FEEDPARSER_AVAILABLE = False

try:
    import yfinance as yf
    _YFINANCE_AVAILABLE = True
except ImportError:
    yf = None
    _YFINANCE_AVAILABLE = False

from urllib.parse import quote
from fastapi import APIRouter
from app.core.config import logger

router = APIRouter(prefix="/market", tags=["market"])

# ── In-memory cache ─────────────────────────────────────────────────────────
_cache: dict = {}
_cache_lock = threading.Lock()

INDICES_TTL = 60      # seconds
NEWS_TTL    = 300     # seconds

# ── Indices to fetch ─────────────────────────────────────────────────────────
INDICES = {
    "NIFTY 50":    "^NSEI",
    "SENSEX":      "^BSESN",
    "BANK NIFTY":  "^NSEBANK",
    "INDIA VIX":   "^INDIAVIX",
    "S&P 500":     "^GSPC",
    "NASDAQ":      "^IXIC",
    "DOW JONES":   "^DJI",
    "FTSE 100":    "^FTSE",
    "NIKKEI 225":  "^N225",
    "HANG SENG":   "^HSI",
    "GOLD":        "GC=F",
    "CRUDE OIL":   "CL=F",
}

# ── News RSS feeds ────────────────────────────────────────────────────────────
NEWS_FEEDS = [
    {"label": "India Markets",   "query": "India stock market NSE BSE NIFTY"},
    {"label": "Global Markets",  "query": "global stock market S&P 500 Fed interest rate"},
    {"label": "Economy",         "query": "Indian economy RBI inflation GDP"},
    {"label": "Sectors",         "query": "IT pharma banking auto FMCG India sector stock"},
    {"label": "Earnings",        "query": "quarterly results earnings India listed company"},
]


def _fetch_indices() -> list[dict]:
    tickers = list(INDICES.values())
    results = []
    if yf is None:
        logger.warning("[yellow]yfinance is not installed; skipping indices fetch[/yellow]")
        for name, sym in INDICES.items():
            results.append({"name": name, "symbol": sym, "price": None,
                            "change": None, "change_pct": None, "error": "yfinance not installed"})
        return results
    try:
        data = yf.download(tickers, period="5d", interval="1d", group_by="ticker",
                           auto_adjust=True, progress=False, threads=True)
        for name, sym in INDICES.items():
            try:
                if len(tickers) == 1:
                    hist = data
                else:
                    hist = data[sym]
                if hist is None or hist.empty:
                    results.append({"name": name, "symbol": sym, "price": None,
                                    "change": None, "change_pct": None, "error": "no data"})
                    continue
                hist = hist.dropna(subset=["Close"])
                if len(hist) < 1:
                    results.append({"name": name, "symbol": sym, "price": None,
                                    "change": None, "change_pct": None, "error": "insufficient rows"})
                    continue
                last_close = float(hist["Close"].iloc[-1])
                prev_close = float(hist["Close"].iloc[-2]) if len(hist) >= 2 else last_close
                change     = round(last_close - prev_close, 2)
                change_pct = round((change / prev_close) * 100, 2) if prev_close else 0.0
                results.append({
                    "name":       name,
                    "symbol":     sym,
                    "price":      round(last_close, 2),
                    "change":     change,
                    "change_pct": change_pct,
                })
            except Exception as e:
                results.append({"name": name, "symbol": sym, "price": None,
                                "change": None, "change_pct": None, "error": str(e)})
    except Exception as e:
        logger.error(f"[red]Market route: yfinance bulk download failed — {e}[/red]")
        for name, sym in INDICES.items():
            results.append({"name": name, "symbol": sym, "price": None,
                            "change": None, "change_pct": None, "error": str(e)})
    return results


def _fetch_news(limit_per_feed: int = 8) -> list[dict]:
    news = []
    if feedparser is None:
        logger.warning("[yellow]feedparser is not installed; skipping dashboard news fetch[/yellow]")
        return news
    import requests
    import time
    seen: set[str] = set()
    for i, feed_cfg in enumerate(NEWS_FEEDS):
        if i > 0:
            time.sleep(1.0)
        try:
            q   = quote(feed_cfg["query"])
            url = f"https://news.google.com/rss/search?q={q}&hl=en-IN&gl=IN&ceid=IN:en"
            # Use requests with a hard timeout — feedparser.parse(url) uses urllib
            # with NO timeout and hangs indefinitely on Cloud Run.
            # Use a non-browser feed-reader User-Agent to avoid both 503 rate-limits and Cookie Consent redirects.
            headers = {"User-Agent": "Mozilla/5.0 (compatible; ArthaVest-NewsReader/1.0; +https://github.com/kurtmckee/feedparser)"}
            resp = requests.get(url, headers=headers, timeout=15)
            if resp.status_code != 200:
                logger.warning(f"[yellow]Market news RSS HTTP {resp.status_code} for '{feed_cfg['label']}'[/yellow]")
                continue
            feed = feedparser.parse(resp.content)
            count = 0
            for entry in feed.entries:
                title = (entry.get("title") or "").strip()
                if not title or title.lower() in seen:
                    continue
                seen.add(title.lower())
                link    = entry.get("link", "")
                source  = entry.get("source", {}).get("title", "") if isinstance(entry.get("source"), dict) else ""
                pub_raw = entry.get("published", "")
                # feedparser exposes a parsed time tuple (published_parsed) we can use
                # to build a real epoch for reliable newest-first sorting. RSS feeds
                # interleave fresh and stale items, so without this the UI shows
                # months-old headlines above today's.
                pub_ts = 0.0
                pp = entry.get("published_parsed")
                if pp:
                    try:
                        import calendar
                        pub_ts = calendar.timegm(pp)
                    except Exception:
                        pub_ts = 0.0
                news.append({
                    "category": feed_cfg["label"],
                    "title":    title,
                    "source":   source,
                    "link":     link,
                    "published": pub_raw,
                    "_pub_ts":  pub_ts,
                })
                count += 1
                if count >= limit_per_feed:
                    break
        except Exception as e:
            logger.warning(f"[yellow]Market news RSS failed for '{feed_cfg['label']}': {e}[/yellow]")
    # Sort newest-first so recent headlines surface above stale feed entries.
    news.sort(key=lambda n: n.get("_pub_ts") or 0.0, reverse=True)
    return news


def _get_cached(key: str, ttl: int, fetcher):
    with _cache_lock:
        entry = _cache.get(key)
        if entry and (time.time() - entry["ts"]) < ttl:
            return entry["data"], False
    data  = fetcher()
    with _cache_lock:
        _cache[key] = {"data": data, "ts": time.time()}
    return data, True


def _public_news(news: list[dict]) -> list[dict]:
    """Strip internal-only keys (e.g. the _pub_ts sort helper) from news items
    before they cross the API boundary."""
    return [{k: v for k, v in n.items() if not k.startswith("_")} for n in news]


@router.get("/dashboard")
def get_dashboard():
    """Returns indices + multi-category news for the Dashboard page."""
    indices, _ = _get_cached("indices", INDICES_TTL, _fetch_indices)
    news,    _ = _get_cached("news",    NEWS_TTL,    _fetch_news)
    return {
        "indices": indices,
        "news":    _public_news(news),
        "fetched_at": time.time(),
    }


@router.get("/news")
def get_news(category: str = None, search: str = None, page: int = 1, limit: int = 10):
    """Returns paginated news list, optionally filtered by category label and search query."""
    news, _ = _get_cached("news", NEWS_TTL, _fetch_news)
    if category:
        news = [n for n in news if n.get("category", "").lower() == category.lower()]
    if search and search.strip():
        q = search.strip().lower()
        news = [n for n in news if q in (n.get("title") or "").lower() or q in (n.get("source") or "").lower()]
    total = len(news)
    if page < 1:
        page = 1
    if limit < 1:
        limit = 10
    total_pages = max(1, -(-total // limit))  # ceil division
    offset = (page - 1) * limit
    items = news[offset : offset + limit]
    return {"count": total, "page": page, "total_pages": total_pages, "items": _public_news(items)}


@router.get("/indices")
def get_indices():
    """Returns current index quotes."""
    indices, _ = _get_cached("indices", INDICES_TTL, _fetch_indices)
    return indices
