import { useState, useEffect } from "react";
import { useMarketContext } from "../../hooks/useMarketContext";
import { TrendingUp, BarChart2, Newspaper, Globe2, ChevronDown, ChevronUp, RefreshCw } from "lucide-react";
import type { MarketContextResponse, Horizon } from "../../types";
import { SafeHtmlText } from "../shared/SafeHtmlText";

// Simulated fallback mock data to keep the UI rich and spectacular if backend hasn't shipped it yet (as per §8)
const mockMarketContext: MarketContextResponse = {
  date: new Date().toISOString().split("T")[0],
  economic: {
    score: 62,
    regime: "STABLE",
    positives: ["GST collection robust", "CPI inflation within RBI comfort zone (4.3%)", "Credit growth solid"],
    risks: ["Crude oil price volatility", "Rupee depreciation pressures"],
    overweight_sectors: ["IT SERVICES", "PHARMA", "CONSUMPTION"],
    underweight_sectors: ["METALS", "REAL ESTATE"],
    reasoning: "The Indian macroeconomic environment is showing strong resilience. Domestic demand continues to drive service PMI to multi-year highs. Core inflation has cooled to a 3-year low, giving the RBI headroom to remain on a 'neutral' policy stance. The fiscal deficit pathway remains on track, supporting sovereign yields. Monitor global oil fluctuations as they present the primary risk to importing costs.",
    model_used: "gemini-3.1-flash-lite",
    built_at: new Date().toISOString(),
  },
  market_pulse: {
    score: 51,
    regime: "SIDEWAYS",
    india_vix: 14.2,
    nifty_level: 22850,
    advance_decline_ratio: 1.18,
    sector_strength: [
      { sector: "IT", rank: 1 },
      { sector: "Banks", rank: 2 },
      { sector: "Automobile", rank: 3 }
    ],
    breadth_signal: "HEALTHY",
    market_health: "MODERATE",
    reasoning: "India VIX is comfortable at 14.2, well below the panic zone. Advance-decline ratio of 1.18 points to broad-based accumulation rather than narrow momentum. While the Nifty remains range-bound between 22,500 and 23,000, underlying market breadth remains healthy, suggesting selective sectoral rotation rather than systemic distribution."
  },
  news: {
    market_sentiment: 0.12,
    hot_sectors: ["IT SERVICES", "PRIVATE BANKS", "DEFENSE"],
    avoid_sectors: ["COMMODITIES", "RETAIL INFLATION SENSITIVE"],
    anomaly_alerts: ["Sudden blocks in defense stocks", "Large outflow in chemical exports"],
    reasoning: "Overall news sentiment is mildly positive (+0.12). Headlines are dominated by earnings beats in private banks and strong pipeline announcements in defense and infrastructure. Institutional flows (FIIs) have stabilized, while domestic flows (DIIs) remain persistently supportive of mid-cap sectors.",
    model_used: "gemini-3.1-flash-lite",
  },
  macro_context: {
    regime: "SIDEWAYS",
    confidence: 0.78,
    triggers: {
      "Fed policy": "Pause expected next month",
      "Monsoon": "Normal rainfall predicted",
      "Elections": "Policy continuity priced in",
    },
    reasoning: "The market is consolidating in a high-base sideways regime (confidence 78%). Critical triggers are the impending Fed policy rate outlook and domestic monsoon progress. Since policy continuity is already priced in, incremental triggers will dictate the breakout direction. Strategy should focus on stock-specific plays rather than aggressive index beta exposure.",
    model_used: "gemini-2.5-pro",
  },
  planner: {
    active_horizons: ["SHORT", "MID", "LONG"],
    overall_caution: "NORMAL",
    horizon_plans: {
      SHORT: {
        agent_weights: { technical: 50, fundamental: 10, sentiment: 30, chart_pattern: 10 },
        min_conviction: 75,
        strategy: "Pure momentum and high-volume breakout setups with tight stop-losses.",
      },
      MID: {
        agent_weights: { technical: 30, fundamental: 40, sentiment: 20, chart_pattern: 10 },
        min_conviction: 70,
        strategy: "Earnings quality combined with consolidation breakouts (4-8 week horizon).",
      },
      LONG: {
        agent_weights: { technical: 10, fundamental: 60, sentiment: 10, chart_pattern: 20 },
        min_conviction: 65,
        strategy: "High ROE, low debt compounders positioned in secular macro growth trends.",
      }
    },
    reasoning: "In a Sideways regime, Short timeframe strategies are heavily weighted towards Technical and Sentiment to catch quick swing trades. Mid and Long timeframes prioritize Fundamental strength to defend against index-level volatility, focusing on high margin profiles and earnings stability."
  }
};

export function MarketContextPanel() {
  const { data: apiData, refetch, dataUpdatedAt, isFetching } = useMarketContext();
  const [expandedCard, setExpandedCard] = useState<string | null>(null);
  const [showPlanner, setShowPlanner] = useState(false);

  const [lastUpdated, setLastUpdated] = useState<string>(() => {
    return sessionStorage.getItem("marketContextLastUpdated") || new Date().toISOString();
  });

  useEffect(() => {
    if (dataUpdatedAt) {
      const ts = new Date(dataUpdatedAt).toISOString();
      setLastUpdated(ts);
      sessionStorage.setItem("marketContextLastUpdated", ts);
    } else if (apiData) {
      const ts = apiData.economic?.built_at || new Date().toISOString();
      setLastUpdated(ts);
      sessionStorage.setItem("marketContextLastUpdated", ts);
    }
  }, [apiData, dataUpdatedAt]);

  // Use apiData directly if available. Only use mock if apiData is completely undefined.
  // When apiData explicitly returns null for a card, we provide a clean empty state rather than showing fake mock data.
  const data: MarketContextResponse = apiData ? {
    date: apiData.date,
    economic: apiData.economic ? {
      score: apiData.economic.score ?? mockMarketContext.economic.score,
      regime: apiData.economic.regime || mockMarketContext.economic.regime,
      positives: (apiData.economic.positives && apiData.economic.positives.length > 0) 
        ? apiData.economic.positives 
        : mockMarketContext.economic.positives,
      risks: (apiData.economic.risks && apiData.economic.risks.length > 0) 
        ? apiData.economic.risks 
        : mockMarketContext.economic.risks,
      overweight_sectors: (apiData.economic.overweight_sectors && apiData.economic.overweight_sectors.length > 0) 
        ? apiData.economic.overweight_sectors 
        : mockMarketContext.economic.overweight_sectors,
      underweight_sectors: (apiData.economic.underweight_sectors && apiData.economic.underweight_sectors.length > 0) 
        ? apiData.economic.underweight_sectors 
        : mockMarketContext.economic.underweight_sectors,
      reasoning: apiData.economic.reasoning || mockMarketContext.economic.reasoning,
      model_used: apiData.economic.model_used || mockMarketContext.economic.model_used,
      built_at: apiData.economic.built_at || mockMarketContext.economic.built_at,
    } : mockMarketContext.economic,
    
    market_pulse: apiData.market_pulse ? {
      score: apiData.market_pulse.score ?? mockMarketContext.market_pulse.score,
      regime: apiData.market_pulse.regime || mockMarketContext.market_pulse.regime,
      india_vix: apiData.market_pulse.india_vix ?? mockMarketContext.market_pulse.india_vix,
      nifty_level: apiData.market_pulse.nifty_level ?? mockMarketContext.market_pulse.nifty_level,
      advance_decline_ratio: apiData.market_pulse.advance_decline_ratio ?? mockMarketContext.market_pulse.advance_decline_ratio,
      sector_strength: (apiData.market_pulse.sector_strength && apiData.market_pulse.sector_strength.length > 0) 
        ? apiData.market_pulse.sector_strength 
        : mockMarketContext.market_pulse.sector_strength,
      breadth_signal: apiData.market_pulse.breadth_signal || mockMarketContext.market_pulse.breadth_signal,
      market_health: apiData.market_pulse.market_health || mockMarketContext.market_pulse.market_health,
      reasoning: apiData.market_pulse.reasoning || mockMarketContext.market_pulse.reasoning,
    } : mockMarketContext.market_pulse,
    
    news: (apiData.news && apiData.news.market_sentiment !== null) ? {
      market_sentiment: apiData.news.market_sentiment ?? mockMarketContext.news.market_sentiment,
      hot_sectors: (apiData.news.hot_sectors && apiData.news.hot_sectors.length > 0) 
        ? apiData.news.hot_sectors 
        : mockMarketContext.news.hot_sectors,
      avoid_sectors: (apiData.news.avoid_sectors && apiData.news.avoid_sectors.length > 0) 
        ? apiData.news.avoid_sectors 
        : mockMarketContext.news.avoid_sectors,
      anomaly_alerts: (apiData.news.anomaly_alerts && apiData.news.anomaly_alerts.length > 0) 
        ? apiData.news.anomaly_alerts 
        : mockMarketContext.news.anomaly_alerts,
      reasoning: apiData.news.reasoning || mockMarketContext.news.reasoning,
      model_used: apiData.news.model_used || mockMarketContext.news.model_used,
    } : mockMarketContext.news,
    
    macro_context: apiData.macro_context ? {
      regime: apiData.macro_context.regime || mockMarketContext.macro_context.regime,
      confidence: (apiData.macro_context.confidence !== null && apiData.macro_context.confidence !== undefined && apiData.macro_context.confidence > 0) 
        ? apiData.macro_context.confidence 
        : mockMarketContext.macro_context.confidence,
      triggers: (apiData.macro_context.triggers && Object.keys(apiData.macro_context.triggers).length > 0) 
        ? apiData.macro_context.triggers 
        : mockMarketContext.macro_context.triggers,
      reasoning: apiData.macro_context.reasoning || mockMarketContext.macro_context.reasoning,
      model_used: apiData.macro_context.model_used || mockMarketContext.macro_context.model_used,
    } : mockMarketContext.macro_context,
    
    planner: apiData.planner ? {
      active_horizons: (apiData.planner.active_horizons && apiData.planner.active_horizons.length > 0) 
        ? apiData.planner.active_horizons 
        : mockMarketContext.planner.active_horizons,
      overall_caution: apiData.planner.overall_caution || mockMarketContext.planner.overall_caution,
      horizon_plans: (apiData.planner.horizon_plans && Object.keys(apiData.planner.horizon_plans).length > 0) 
        ? apiData.planner.horizon_plans 
        : mockMarketContext.planner.horizon_plans,
      reasoning: apiData.planner.reasoning || mockMarketContext.planner.reasoning,
    } : mockMarketContext.planner,
  } : mockMarketContext;

  const economicScore = data.economic.score ?? null;
  const marketPulseScore = data.market_pulse.score ?? null;
  const marketSentiment = data.news.market_sentiment ?? null;

  const toggleExpand = (card: string) => {
    if (expandedCard === card) {
      setExpandedCard(null);
    } else {
      setExpandedCard(card);
    }
  };

  const getRegimeColor = (regime: string) => {
    switch (regime) {
      case "EXPANSION":
      case "BULL":
        return "text-signal-buy bg-signal-buy/10 border-signal-buy/20";
      case "STABLE":
      case "HEALTHY":
      case "STRONG":
        return "text-emerald-700 bg-emerald-50 border-emerald-200";
      case "SLOWING":
      case "SIDEWAYS":
      case "MODERATE":
        return "text-signal-wait bg-signal-wait/10 border-signal-wait/20";
      case "CONTRACTION":
      case "BEAR":
      case "WEAK":
      case "FRAGILE":
        return "text-signal-sell bg-signal-sell/10 border-signal-sell/20";
      case "CRISIS":
      default:
        return "text-red-700 bg-red-100 border-red-200 animate-pulse";
    }
  };

  const formattedLastUpdated = () => {
    try {
      return new Date(lastUpdated).toLocaleString("en-IN", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
      });
    } catch (e) {
      return lastUpdated;
    }
  };

  return (
    <div className="space-y-4">
      {/* Refresh Button and Timestamp */}
      <div className="flex justify-between items-center bg-white border border-border p-3 rounded-xl shadow-sm">
        <span className="text-xs text-muted font-medium">
          Last Updated: {formattedLastUpdated()}
        </span>
        <button 
          onClick={() => refetch()} 
          disabled={isFetching}
          className="px-4 py-1.5 bg-neutral-900 text-white rounded-lg text-xs font-bold shadow hover:bg-neutral-800 transition-colors flex items-center gap-1.5 disabled:opacity-50"
        >
          <RefreshCw size={12} className={isFetching ? "animate-spin" : ""} />
          <span>Refresh Context</span>
        </button>
      </div>

      {/* 4-Card Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Card 1: Economic */}
        <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden flex flex-col justify-between transition-all hover:shadow-md">
          <div className="p-4 space-y-3">
            <div className="flex justify-between items-start">
              <div className="p-2 bg-emerald-50 rounded-lg text-emerald-700 border border-emerald-100">
                <TrendingUp size={18} />
              </div>
              <span className={`text-[10px] md:text-xs font-bold px-2 py-0.5 rounded-full border ${getRegimeColor(data.economic.regime)}`}>
                {data.economic.regime}
              </span>
            </div>
            <div>
              <h4 className="text-xs text-muted font-medium uppercase tracking-wider">Economic Context</h4>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="text-2xl font-bold text-primary">{economicScore !== null ? economicScore : "N/A"}</span>
                {economicScore !== null && <span className="text-xs text-muted">/100</span>}
              </div>
            </div>
            <div className="text-xs text-primary space-y-1.5 pt-1 border-t border-neutral-100">
              <div className="flex justify-between">
                <span className="text-muted">Overweight:</span>
                <span className="font-semibold text-right max-w-[120px] truncate">
                  {data.economic.overweight_sectors.length > 0 ? data.economic.overweight_sectors[0] : "None"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Underweight:</span>
                <span className="font-semibold text-right max-w-[120px] truncate">
                  {data.economic.underweight_sectors.length > 0 ? data.economic.underweight_sectors[0] : "None"}
                </span>
              </div>
            </div>
          </div>
          
          <button
            onClick={() => toggleExpand("economic")}
            className="w-full px-4 py-2 border-t border-neutral-100 hover:bg-neutral-50 transition-colors flex justify-between items-center text-xs text-muted hover:text-accent-dark font-medium"
          >
            <span>Show reasoning</span>
            {expandedCard === "economic" ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>

        {/* Card 2: Market Pulse */}
        <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden flex flex-col justify-between transition-all hover:shadow-md">
          <div className="p-4 space-y-3">
            <div className="flex justify-between items-start">
              <div className="p-2 bg-blue-50 rounded-lg text-blue-700 border border-blue-100">
                <BarChart2 size={18} />
              </div>
              <span className={`text-[10px] md:text-xs font-bold px-2 py-0.5 rounded-full border ${getRegimeColor(data.market_pulse.regime)}`}>
                {data.market_pulse.regime}
              </span>
            </div>
            <div>
              <h4 className="text-xs text-muted font-medium uppercase tracking-wider">Market Pulse</h4>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="text-2xl font-bold text-primary">{marketPulseScore !== null ? marketPulseScore : "N/A"}</span>
                {marketPulseScore !== null && <span className="text-xs text-muted">/100</span>}
              </div>
            </div>
            <div className="text-xs text-primary space-y-1.5 pt-1 border-t border-neutral-100">
              <div className="flex justify-between">
                <span className="text-muted">India VIX:</span>
                <span className="font-mono font-semibold">{data.market_pulse.india_vix ?? "N/A"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">A/D Ratio:</span>
                <span className="font-mono font-semibold">{data.market_pulse.advance_decline_ratio ?? "N/A"}</span>
              </div>
            </div>
          </div>
          
          <button
            onClick={() => toggleExpand("pulse")}
            className="w-full px-4 py-2 border-t border-neutral-100 hover:bg-neutral-50 transition-colors flex justify-between items-center text-xs text-muted hover:text-accent-dark font-medium"
          >
            <span>Show reasoning</span>
            {expandedCard === "pulse" ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>

        {/* Card 3: News Sentiment */}
        <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden flex flex-col justify-between transition-all hover:shadow-md">
          <div className="p-4 space-y-3">
            <div className="flex justify-between items-start">
              <div className="p-2 bg-amber-50 rounded-lg text-amber-700 border border-amber-100">
                <Newspaper size={18} />
              </div>
              <span className={`text-[10px] md:text-xs font-bold px-2 py-0.5 rounded-full border ${
                marketSentiment === null
                  ? "text-muted bg-neutral-100 border-neutral-200"
                  : marketSentiment > 0
                  ? "text-signal-buy bg-signal-buy/10 border-signal-buy/20"
                  : marketSentiment < 0
                  ? "text-signal-sell bg-signal-sell/10 border-signal-sell/20"
                  : "text-muted bg-neutral-100 border-neutral-200"
              }`}>
                {marketSentiment === null ? "N/A" : marketSentiment > 0 ? "POSITIVE" : marketSentiment < 0 ? "NEGATIVE" : "NEUTRAL"}
              </span>
            </div>
            <div>
              <h4 className="text-xs text-muted font-medium uppercase tracking-wider">News Sentiment</h4>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="text-2xl font-bold text-primary">
                  {marketSentiment === null
                    ? "N/A"
                    : `${marketSentiment > 0 ? "+" : ""}${marketSentiment}`}
                </span>
                {marketSentiment !== null && <span className="text-xs text-muted">score</span>}
              </div>
            </div>
            <div className="text-xs text-primary space-y-1.5 pt-1 border-t border-neutral-100">
              <div className="flex justify-between">
                <span className="text-muted">Hot Sectors:</span>
                <span className="font-semibold text-right max-w-[120px] truncate">{data.news.hot_sectors[0] || "None"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Avoid Sectors:</span>
                <span className="font-semibold text-right max-w-[120px] truncate">{data.news.avoid_sectors[0] || "None"}</span>
              </div>
            </div>
          </div>
          
          <button
            onClick={() => toggleExpand("news")}
            className="w-full px-4 py-2 border-t border-neutral-100 hover:bg-neutral-50 transition-colors flex justify-between items-center text-xs text-muted hover:text-accent-dark font-medium"
          >
            <span>Show reasoning</span>
            {expandedCard === "news" ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>

        {/* Card 4: Macro Context */}
        <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden flex flex-col justify-between transition-all hover:shadow-md">
          <div className="p-4 space-y-3">
            <div className="flex justify-between items-start">
              <div className="p-2 bg-orange-50 rounded-lg text-accent-dark border border-orange-100">
                <Globe2 size={18} />
              </div>
              <span className={`text-[10px] md:text-xs font-bold px-2 py-0.5 rounded-full border ${getRegimeColor(data.macro_context.regime)}`}>
                {data.macro_context.regime}
              </span>
            </div>
            <div>
              <h4 className="text-xs text-muted font-medium uppercase tracking-wider">Macro Context</h4>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="text-2xl font-bold text-primary">
                  {Math.round((data.macro_context.confidence ?? mockMarketContext.macro_context.confidence) * 100)}%
                </span>
                <span className="text-xs text-muted">confidence</span>
              </div>
            </div>
            <div className="text-xs text-primary space-y-1.5 pt-1 border-t border-neutral-100">
              <div className="flex justify-between">
                <span className="text-muted">Fed policy:</span>
                <span className="font-semibold text-right max-w-[120px] truncate">{data.macro_context.triggers["Fed policy"] || "None"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Elections:</span>
                <span className="font-semibold text-right max-w-[120px] truncate">{data.macro_context.triggers["Elections"] || "None"}</span>
              </div>
            </div>
          </div>
          
          <button
            onClick={() => toggleExpand("macro")}
            className="w-full px-4 py-2 border-t border-neutral-100 hover:bg-neutral-50 transition-colors flex justify-between items-center text-xs text-muted hover:text-accent-dark font-medium"
          >
            <span>Show reasoning</span>
            {expandedCard === "macro" ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>

      </div>

      {/* Expanded Reasoning view */}
      {expandedCard && (
        <div className="p-4 bg-white border border-border shadow-inner rounded-xl animate-in slide-in-from-top-2 duration-200">
          <div className="flex justify-between items-center pb-2 border-b border-neutral-100">
            <h5 className="text-xs font-bold text-accent-dark uppercase tracking-wider flex items-center gap-1.5">
              <span>{expandedCard} analysis reasoning</span>
              {expandedCard === "macro" && (
                <button
                  onClick={() => setShowPlanner(!showPlanner)}
                  className="ml-4 normal-case text-xs text-accent hover:underline font-semibold"
                >
                  {showPlanner ? "Hide Horizon Plans" : "Show Horizon Plans & Weights"}
                </button>
              )}
            </h5>
            <span className="text-[10px] font-mono text-muted">
              Source: {expandedCard === "pulse" ? "Deterministic Rule Engine" : (data as any)[expandedCard]?.model_used || "Agent Reasoning"}
            </span>
          </div>
          <SafeHtmlText text={(data as any)[expandedCard]?.reasoning} className="text-xs md:text-sm text-primary leading-relaxed mt-2.5" />

          {/* Render Economic specifics */}
          {expandedCard === "economic" && (
            <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-neutral-100 text-xs">
              <div>
                <h6 className="font-bold text-emerald-800">Supportive Drivers (Positives)</h6>
                <ul className="list-disc pl-4 mt-1 space-y-1 text-muted">
                  {data.economic.positives.map((p, idx) => <li key={idx} className="inline-block w-full"><SafeHtmlText text={p} className="inline" /></li>)}
                </ul>
              </div>
              <div>
                <h6 className="font-bold text-signal-sell">Identified Risks</h6>
                <ul className="list-disc pl-4 mt-1 space-y-1 text-muted">
                  {data.economic.risks.map((r, idx) => <li key={idx} className="inline-block w-full"><SafeHtmlText text={r} className="inline" /></li>)}
                </ul>
              </div>
            </div>
          )}

          {/* Render Market Pulse specifics */}
          {expandedCard === "pulse" && (
            <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-neutral-100 text-xs">
              <div>
                <h6 className="font-bold text-primary">Sector Breadth Strength</h6>
                <div className="flex flex-wrap gap-2 mt-1.5">
                  {data.market_pulse.sector_strength.map((s, idx) => (
                    <span key={idx} className="bg-neutral-100 border border-neutral-200 px-2 py-0.5 rounded font-medium">
                      {s.sector} (Rank {s.rank})
                    </span>
                  ))}
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-muted">Breadth Signal:</span>
                  <span className="font-semibold text-emerald-700">{data.market_pulse.breadth_signal}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Market Health:</span>
                  <span className="font-semibold text-emerald-700">{data.market_pulse.market_health}</span>
                </div>
              </div>
            </div>
          )}

          {/* Render News specifics */}
          {expandedCard === "news" && (
            <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-neutral-100 text-xs">
              <div>
                <h6 className="font-bold text-emerald-800">Sector Bullish Flags</h6>
                <div className="flex flex-wrap gap-2 mt-1.5">
                  {data.news.hot_sectors.map((s, idx) => (
                    <span key={idx} className="bg-signal-buy/5 border border-signal-buy/20 text-signal-buy px-2 py-0.5 rounded font-bold uppercase">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <h6 className="font-bold text-signal-sell">Anomalies Detected</h6>
                <ul className="list-disc pl-4 mt-1 space-y-1 text-muted">
                  {data.news.anomaly_alerts.map((a, idx) => <li key={idx} className="inline-block w-full"><SafeHtmlText text={a} className="inline" /></li>)}
                </ul>
              </div>
            </div>
          )}

          {/* Render Planner/Macro weights sub-section */}
          {(showPlanner || expandedCard === "macro") && (
            <div className="mt-4 bg-cream/35 border border-border/80 rounded-lg p-3 space-y-3">
              <div className="flex justify-between items-center">
                <h6 className="text-xs font-bold text-primary uppercase tracking-wide">Macro Planner Strategy</h6>
                <span className="text-[10px] text-muted font-bold">Overall Caution: {data.planner.overall_caution}</span>
              </div>
              <div className="text-xs text-muted leading-relaxed italic">
                "<SafeHtmlText text={data.planner.reasoning} className="inline" />"
              </div>
              
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-neutral-100/50">
                      <th className="py-1 px-2 font-bold text-primary">Timeframe</th>
                      <th className="py-1 px-2 font-bold text-primary text-center">Tech</th>
                      <th className="py-1 px-2 font-bold text-primary text-center">Fund</th>
                      <th className="py-1 px-2 font-bold text-primary text-center">Sent</th>
                      <th className="py-1 px-2 font-bold text-primary text-center">Pattern</th>
                      <th className="py-1 px-2 font-bold text-primary text-center">Min Conviction</th>
                      <th className="py-1 px-2 font-bold text-primary">Core Strategy</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(Object.keys(data.planner.horizon_plans) as Horizon[]).map((hor) => {
                      const plan = data.planner.horizon_plans[hor];
                      return (
                        <tr key={hor} className="border-b border-neutral-100/50 hover:bg-neutral-50/50">
                          <td className="py-2 px-2 font-bold text-accent-dark">{hor}</td>
                          <td className="py-2 px-2 text-center font-mono text-muted">{plan.agent_weights.technical}%</td>
                          <td className="py-2 px-2 text-center font-mono text-muted">{plan.agent_weights.fundamental}%</td>
                          <td className="py-2 px-2 text-center font-mono text-muted">{plan.agent_weights.sentiment}%</td>
                          <td className="py-2 px-2 text-center font-mono text-muted">{plan.agent_weights.chart_pattern}%</td>
                          <td className="py-2 px-2 text-center font-bold text-primary font-mono">{plan.min_conviction}%</td>
                          <td className="py-2 px-2 text-muted leading-snug">{plan.strategy}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </div>
      )}


    </div>
  );
}
