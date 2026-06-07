import React, { useState } from "react";
import { WeatherData, RiderPreferences, GeminiRiderResponse } from "../types";
import { formatTemp, formatWind, getWeatherCodeDetails } from "../utils";
import { AccentTheme } from "../theme";
import { 
  Sparkles, 
  Thermometer, 
  Wind, 
  Droplet, 
  MapPin, 
  Check, 
  Clock, 
  AlertTriangle, 
  RefreshCw, 
  ChevronDown, 
  ChevronUp, 
  Wrench, 
  Coffee, 
  Compass, 
  Layers, 
  ExternalLink,
  Navigation,
  ChevronRight
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface WeatherSummaryProps {
  weather: WeatherData;
  preferences: RiderPreferences;
  isDarkMode?: boolean;
  assessment: GeminiRiderResponse | null;
  aiLoading: boolean;
  aiError: string | null;
  onRefreshAI: () => void;
  activeTheme: AccentTheme;
  onNavigateTab?: (tab: "weather" | "limits" | "routes" | "extras" | "profile") => void;
}

export const WeatherSummary: React.FC<WeatherSummaryProps> = ({ 
  weather, 
  preferences, 
  isDarkMode = true, 
  assessment,
  aiLoading,
  aiError,
  onRefreshAI,
  activeTheme,
  onNavigateTab
}) => {
  const { current, city } = weather;
  const { useImperial, minTemp, maxTemp, maxWind } = preferences;

  const codeDetails = getWeatherCodeDetails(current.weatherCode);

  // Expanded detailed recommendations visibility
  const [showDetailedCoach, setShowDetailedCoach] = useState(false);

  // Embedded maps search alignment
  const [mapSearchType, setMapSearchType] = useState<"location" | "repair" | "cafes" | "paths">("paths");
  const [mapPlatform, setMapPlatform] = useState<"google" | "strava">("google");

  // Dynamic Weather Icon generator with custom styling
  const getWeatherIcon = (code: number) => {
    if (code === 0) return <SunIcon className="w-14 h-14 text-amber-500 drop-shadow-[0_0_12px_rgba(245,158,11,0.5)] animate-spin-slow" />;
    if (code >= 1 && code <= 3) return <CloudSunIcon className="w-14 h-14 text-slate-400 drop-shadow-[0_0_8px_rgba(156,163,175,0.3)]" />;
    if (code === 45 || code === 48) return <CloudFogIcon className="w-14 h-14 text-slate-400 animate-pulse" />;
    if (code >= 51 && code <= 57) return <CloudDrizzleIcon className="w-14 h-14 text-sky-400" />;
    if (code >= 61 && code <= 67) return <CloudRainIcon className="w-14 h-14 text-blue-500" />;
    if (code >= 71 && code <= 77) return <SnowflakeIcon className="w-14 h-14 text-sky-300" />;
    if (code >= 80 && code <= 82) return <CloudRainWindIcon className="w-14 h-14 text-blue-500" />;
    if (code >= 85 && code <= 86) return <SnowflakeIcon className="w-14 h-14 text-sky-300" />;
    if (code >= 95 && code <= 99) return <CloudLightningIcon className="w-14 h-14 text-purple-500 drop-shadow-[0_0_12px_rgba(168,85,247,0.4)]" />;
    return <CloudIcon className="w-14 h-14 text-slate-450" />;
  };

  const getVerdictStyles = (verdict?: string) => {
    if (!verdict) {
      return {
        bg: "from-slate-500/10 to-slate-500/5 border-slate-500/20",
        badge: "bg-slate-500/10 text-slate-400 border border-slate-500/15",
        text: "text-slate-405"
      };
    }
    const color = activeTheme.key;
    switch (verdict.toLowerCase()) {
      case "excellent":
        return {
          bg: `from-emerald-500/10 to-emerald-500/5 border-emerald-500/30`,
          badge: "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20",
          text: "text-emerald-500 dark:text-emerald-400"
        };
      case "good":
        return {
          bg: `from-${color}-500/10 to-${color}-500/5 border-${color}-500/30`,
          badge: `${activeTheme.badgeBg} ${activeTheme.text} border ${activeTheme.border}`,
          text: activeTheme.text
        };
      case "marginal":
        return {
          bg: "from-amber-500/10 to-amber-500/5 border-amber-500/30",
          badge: "bg-amber-500/10 text-amber-500 border border-amber-500/20",
          text: "text-amber-500 dark:text-amber-400"
        };
      case "challenging":
        return {
          bg: "from-orange-500/10 to-orange-500/5 border-orange-500/30",
          badge: "bg-orange-500/10 text-orange-500 border border-orange-500/20",
          text: "text-orange-500 dark:text-orange-400"
        };
      case "dangerous":
        return {
          bg: "from-rose-500/10 to-rose-500/5 border-rose-500/30",
          badge: "bg-rose-500/10 text-rose-500 border border-rose-500/20",
          text: "text-rose-500 dark:text-rose-400"
        };
      default:
        return {
          bg: "from-slate-500/10 to-slate-500/5 border-slate-500/20",
          badge: "bg-slate-500/10 text-slate-400 border border-slate-500/15",
          text: "text-slate-400"
        };
    }
  };

  const vStyle = getVerdictStyles(assessment?.verdict);

  const tempTooCold = current.temperature < minTemp;
  const tempTooHot = current.temperature > maxTemp;
  const windTooStrong = current.windSpeed > maxWind;

  // Custom coordinate and query builder for the Google Static Map Redirect & Embed API
  const getMapQueryString = () => {
    switch (mapSearchType) {
      case "repair":
        return `bike repair shops near ${city}`;
      case "cafes":
        return `cycling friendly coffee shops near ${city}`;
      case "paths":
        return `scenic cycling paths routes near ${city}`;
      case "location":
      default:
        return `${city}`;
    }
  };

  const mapEmbedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(getMapQueryString())}&t=&z=13&ie=UTF8&iwloc=&output=embed`;

  return (
    <div className="space-y-4">
      
      {/* 1. Main Integrated Card: Weather details and AI recommendations in the exact same view */}
      <div 
        className={`relative overflow-hidden border rounded-3xl p-5 md:p-6 transition-all duration-300 ${
          isDarkMode 
            ? "bg-slate-900/90 border-slate-850 text-slate-100 shadow-xl" 
            : "bg-white border-slate-200 text-slate-900 shadow-md"
        }`}
        id="integrated-weather-ai-core"
      >
        {/* Soft atmospheric gradient behind matching active diagnosis */}
        <div className={`absolute top-0 right-0 w-[240px] h-[240px] rounded-full blur-[80px] pointer-events-none opacity-25 transition-all ${
          assessment?.verdict === "Excellent" || assessment?.verdict === "Good" 
            ? `bg-${activeTheme.key}-500/15` 
            : assessment?.verdict === "Marginal" 
              ? "bg-amber-500/10" 
              : assessment?.verdict === "Challenging" || assessment?.verdict === "Dangerous" 
                ? "bg-rose-500/15" 
                : "bg-sky-500/10"
        }`} />

        {/* Current Meteorology Header Grid */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-4 border-b border-slate-100 dark:border-slate-800/60">
          <div className="space-y-1">
            <div className={`flex items-center gap-1.5 text-xs font-black tracking-wider uppercase ${activeTheme.text}`}>
              <MapPin className="w-4 h-4 animate-bounce-slow" />
              <span>{city}</span>
            </div>
            <p className={`text-[10px] font-bold uppercase tracking-wider ${isDarkMode ? "text-slate-500" : "text-slate-400"}`}>
              {preferences.profile?.isRegistered && preferences.profile?.name 
                ? `Custom Co-Pilot Coaching for ${preferences.profile.name}` 
                : "Active Ride Coach"}
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            {assessment && (
              <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest ${vStyle.badge}`}>
                {assessment.verdict}
              </span>
            )}
            {assessment?.isFallback && (
              <span className="text-[8px] font-extrabold uppercase px-1.5 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/25 text-amber-500">
                Rule Heuristics
              </span>
            )}
          </div>
        </div>

        {/* Dense Climate Metrics Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
          
          {/* Weather visualizer */}
          <div className={`flex items-center gap-4 p-4 rounded-2xl border transition-all ${
            isDarkMode ? "bg-slate-950/40 border-slate-850" : "bg-slate-50 border-slate-150"
          }`}>
            <div className="flex-shrink-0">
              {getWeatherIcon(current.weatherCode)}
            </div>
            <div className="space-y-0.5">
              <span className={`text-[9px] font-bold tracking-wider uppercase ${isDarkMode ? "text-slate-500" : "text-slate-450"}`}>
                Current Weather
              </span>
              <div className={`text-3xl font-black ${isDarkMode ? "text-slate-50" : "text-slate-950"}`} id="widget-temp">
                {formatTemp(current.temperature, useImperial)}
              </div>
              <div className={`text-[10px] font-bold text-slate-450 dark:text-slate-400 uppercase tracking-wide`}>
                {codeDetails.description}
              </div>
            </div>
          </div>

          {/* AI Coach Summary Verdict - Integrated inside the exact SAME card as weather */}
          <div className={`p-4 rounded-2xl border flex flex-col justify-between transition-all ${
            aiError 
              ? "bg-rose-500/5 border-rose-500/20" 
              : isDarkMode 
                ? "bg-slate-950/40 border-slate-850" 
                : "bg-slate-50/50 border-slate-150 text-slate-900"
          }`}>
            {aiLoading ? (
              <div className="flex flex-col items-center justify-center py-4 text-center space-y-2 my-auto">
                <div className="w-5 h-5 border-2 border-slate-800 border-t-emerald-500 rounded-full animate-spin" />
                <p className={`text-[10px] font-black uppercase tracking-widest flex items-center gap-1 justify-center animate-pulse ${activeTheme.text}`}>
                  <Sparkles className="w-3 h-3 text-current" /> Formulating route coach...
                </p>
              </div>
            ) : aiError ? (
              <div className="space-y-2 py-0.5 my-auto">
                <div className="flex items-center gap-1.5 text-rose-500 font-extrabold uppercase text-[9px] tracking-wider">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Coach Offline</span>
                </div>
                <p className={`text-[10px] leading-relaxed line-clamp-2 ${isDarkMode ? "text-slate-400" : "text-slate-600"}`}>
                  {aiError}
                </p>
                <button
                  onClick={onRefreshAI}
                  className="text-[8px] font-black uppercase tracking-wider text-emerald-500 hover:text-emerald-400 cursor-pointer flex items-center gap-1 bg-emerald-500/10 px-2 py-1 rounded"
                >
                  <RefreshCw className="w-2.5 h-2.5" /> Retry
                </button>
              </div>
            ) : assessment ? (
              <div className="space-y-2 h-full flex flex-col justify-between">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2.5 text-[9px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-405">
                    <div className="flex items-center gap-1">
                      <Sparkles className={`w-3 h-3 animate-pulse ${activeTheme.text}`} />
                      <span>AI OUTRIDE ADVISORY</span>
                    </div>
                    <button
                      onClick={onRefreshAI}
                      disabled={aiLoading}
                      className={`px-2 py-0.5 rounded-md text-[8.5px] font-black uppercase tracking-wider border cursor-pointer hover:scale-[1.03] active:scale-95 transition-all text-slate-500 dark:text-slate-400 bg-slate-950/20 hover:bg-slate-950/80 border-slate-150 dark:border-slate-800 flex items-center gap-1`}
                      title="Request immediate Google Gemini coach reanalysis"
                    >
                      <RefreshCw className={`w-2.5 h-2.5 ${aiLoading ? "animate-spin" : ""}`} />
                      <span>{aiLoading ? "Analyzing..." : "Reanalyze"}</span>
                    </button>
                  </div>
                  <p className={`text-[11px] leading-relaxed font-semibold italic ${isDarkMode ? "text-slate-200" : "text-slate-700"}`}>
                    "{assessment.summary}"
                  </p>
                </div>

                {/* Compact Best Window tag inside same card */}
                <div className="space-y-2.5">
                  <div className={`p-1.5 rounded-xl flex items-center gap-2 border leading-none ${
                    isDarkMode ? "bg-slate-950/60 border-slate-850/80" : "bg-white border-slate-200 shadow-xs"
                  }`}>
                    <Clock className={`w-3.5 h-3.5 flex-shrink-0 animate-pulse ${activeTheme.text}`} />
                    <div className="text-[9.5px]">
                      <span className="text-[8px] uppercase font-bold text-slate-500 block leading-none mb-0.5">Best timing today:</span>
                      <span className={`font-black uppercase tracking-tight block ${activeTheme.text}`}>{assessment.bestTimeWindow}</span>
                    </div>
                  </div>

                  {onNavigateTab && (
                    <button
                      onClick={() => onNavigateTab("routes")}
                      className={`w-full p-2 rounded-xl flex items-center justify-between border cursor-pointer text-left hover:scale-[1.01] transition-all leading-none ${
                        isDarkMode 
                          ? "bg-slate-950/40 border-slate-850 hover:bg-slate-950 hover:border-slate-800" 
                          : "bg-emerald-50/10 border-emerald-100 hover:bg-emerald-50 text-emerald-950"
                      }`}
                    >
                      <div className="flex items-center gap-2 select-none">
                        <Compass className={`w-3.5 h-3.5 flex-shrink-0 animate-pulse ${activeTheme.text}`} />
                        <div className="text-[9.5px]">
                          <span className="text-[8px] uppercase font-bold text-slate-500 block leading-none mb-0.5">Nearby Bike Paths:</span>
                          <span className="font-extrabold text-slate-800 dark:text-slate-200 block transition-colors mt-0.5">
                            View bike paths in {city}
                          </span>
                        </div>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-4 text-center my-auto">
                <Sparkles className="w-5 h-5 text-slate-600 animate-pulse" />
                <p className="text-[10px] font-semibold text-slate-450 mt-1">Pending evaluative advice...</p>
              </div>
            )}
          </div>
        </div>

        {/* Dynamic Warning Warning Indicators list in Widget */}
        <div className="grid grid-cols-3 gap-2.5 mt-2 pt-3 border-t border-dashed border-slate-200 dark:border-slate-800/60">
          
          {/* Temp comfort */}
          <div className={`p-2 rounded-xl border text-center ${
            tempTooCold || tempTooHot 
              ? "bg-rose-500/10 border-rose-500/20 text-rose-500" 
              : isDarkMode ? "bg-slate-950/20 border-slate-850 text-slate-300" : "bg-slate-50 border-slate-150 text-slate-705"
          }`}>
            <span className="block text-[8px] uppercase font-bold text-slate-500 tracking-wider">Apparent</span>
            <span className="text-[11px] font-black block mt-0.5">{formatTemp(current.apparentTemperature, useImperial)}</span>
            <span className="text-[7.5px] font-bold block mt-1 uppercase">
              {tempTooCold ? "⚠️ Cold" : tempTooHot ? "⚠️ Warm" : "✓ Comfortable"}
            </span>
          </div>

          {/* Wind gusts warning */}
          <div className={`p-2 rounded-xl border text-center ${
            windTooStrong 
              ? "bg-rose-500/10 border-rose-500/20 text-rose-500" 
              : isDarkMode ? "bg-slate-950/20 border-slate-850 text-slate-350" : "bg-slate-50 border-slate-150 text-slate-700"
          }`}>
            <span className="block text-[8px] uppercase font-bold text-slate-500 tracking-wider">Wind</span>
            <span className="text-[11px] font-black block mt-0.5">{formatWind(current.windSpeed, useImperial)}</span>
            <span className="text-[7.5px] font-bold block mt-1 uppercase">
              {windTooStrong ? "⚠️ Strong" : "✓ Safe Breeze"}
            </span>
          </div>

          {/* Rain or Spray threat */}
          <div className={`p-2 rounded-xl border text-center ${
            current.precipitation > 0 
              ? "bg-blue-500/10 border-blue-500/20 text-blue-505" 
              : isDarkMode ? "bg-slate-950/20 border-slate-850 text-slate-300" : "bg-slate-50 border-slate-150 text-slate-700"
          }`}>
            <span className="block text-[8px] uppercase font-bold text-slate-500 tracking-wider">Precipitation</span>
            <span className="text-[11px] font-black block mt-0.5">{current.precipitation} mm</span>
            <span className="text-[7.5px] font-bold block mt-1 uppercase">
              {current.precipitation > 0 ? "🌧️ Wet Spray" : "✓ Road Dry"}
            </span>
          </div>
        </div>

        {/* 2B. Detailed collapse for "See more" AI insights */}
        {assessment && (
          <div className="mt-3">
            <button
              onClick={() => setShowDetailedCoach(!showDetailedCoach)}
              className={`w-full py-2 px-3 mt-1 rounded-xl text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer border ${
                isDarkMode 
                  ? "bg-slate-950/80 border-slate-850 text-slate-300 hover:text-slate-100 hover:bg-slate-900" 
                  : "bg-slate-50 border-slate-150 text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              }`}
            >
              <span>{showDetailedCoach ? "Collapse Detailed Insights" : "See More Coach Insights..."}</span>
              {showDetailedCoach ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            <AnimatePresence>
              {showDetailedCoach && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.22 }}
                  className="overflow-hidden mt-3 pt-3.5 border-t border-dashed border-slate-800/80 space-y-4 text-left"
                >
                  {/* Outerwear checklist suggestions */}
                  <div className={`p-3.5 rounded-2xl border ${isDarkMode ? "bg-slate-950/50 border-slate-850" : "bg-slate-50 border-slate-200"}`}>
                    <h4 className="text-[9.5px] font-extrabold uppercase text-slate-400 tracking-widest mb-2 flex items-center gap-1.5">
                      <Layers className={`w-3.5 h-3.5 ${activeTheme.text}`} /> 
                      Recommended Outerwear Kit
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {assessment.clothing?.map((item, id) => (
                        <span 
                          key={id}
                          className="px-2.5 py-1.5 rounded-xl text-[10.5px] font-semibold bg-white/5 border border-white/5 text-slate-300 flex items-center gap-1 shadow-xs dark:bg-slate-900 dark:border-slate-800"
                        >
                          <Check className="w-3 h-3 text-emerald-500" />
                          <span>{item}</span>
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Safety & hazards report */}
                  <div className={`p-3.5 rounded-2xl border ${isDarkMode ? "bg-slate-950/50 border-slate-850" : "bg-slate-50 border-slate-200"}`}>
                    <h4 className="text-[9.5px] font-extrabold uppercase text-rose-500 tracking-widest mb-2 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-rose-500" /> 
                      Safety & Road Conditions Warnlist
                    </h4>
                    <ul className="space-y-1.5">
                      {assessment.safetyWarnings?.map((warning, id) => (
                        <li key={id} className="text-[10px] font-medium leading-relaxed flex items-start gap-1.5 text-slate-300 dark:text-slate-200">
                          <span className="text-rose-500 font-extrabold mt-0.5">•</span>
                          <span>{warning}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>

    </div>
  );
};

// SVG minimal icons
const SunIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>
  </svg>
);

const CloudSunIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M12 2v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="M20 12h2"/><path d="m19.07 4.93-1.41 1.41"/><path d="M15.9 10.1A5.5 5.5 0 0 0 9 10.1"/><path d="M17 18a5 5 0 0 0-1-9.9 4.5 4.5 0 0 0-8.5 1.1A4 4 0 0 0 8 17h9a1 1 0 0 0 0-2"/>
  </svg>
);

const CloudFogIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M4 14.89a6 6 0 1 1 15.67-4.89 5 5 0 0 1-1.37 9.5H5a4.7 4.7 0 0 1-1-9.5Zm4 4.5h8M8 16h8"/>
  </svg>
);

const CloudDrizzleIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M4 14.89a6 6 0 1 1 15.67-4.89 5 5 0 0 1-1.37 9.5H5a4.7 4.7 0 0 1-1-9.5Z"/><path d="M8 19v2"/><path d="M12 20v2"/><path d="M16 19v2"/>
  </svg>
);

const CloudRainIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M4 14.89a6 6 0 1 1 15.67-4.89 5 5 0 0 1-1.37 9.5H5a4.7 4.7 0 0 1-1-9.5Z"/><path d="m8 19-2 3"/><path d="m12 19-2 3"/><path d="m16 19-2 3"/>
  </svg>
);

const SnowflakeIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <line x1="2" y1="12" x2="22" y2="12"/><line x1="12" y1="2" x2="12" y2="22"/><line x1="20" y1="4" x2="4" y2="20"/><line x1="4" y1="4" x2="20" y2="20"/>
  </svg>
);

const CloudRainWindIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M4 14.89a6 6 0 1 1 15.67-4.89 5 5 0 0 1-1.37 9.5H5a4.7 4.7 0 0 1-1-9.5Z"/><path d="m9.2 22 1.6-3"/><path d="m14 22 1.6-3"/>
  </svg>
);

const CloudLightningIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M19 16.9A5 5 0 0 0 18 7h-1.26a8 8 0 1 0-11.62 8.58"/><path d="m13 11-4 6h6l-3 5"/>
  </svg>
);

const CloudIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M4 14.89a6 6 0 1 1 15.67-4.89 5 5 0 0 1-1.37 9.5H5a4.7 4.7 0 0 1-1-9.5Z"/>
  </svg>
);
