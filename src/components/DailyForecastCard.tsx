import React from "react";
import { WeatherData, RiderPreferences } from "../types";
import { formatTemp, formatWind, getWeatherCodeDetails } from "../utils";
import { AccentTheme } from "../theme";
import * as Icons from "lucide-react";

interface DailyForecastProps {
  weather: WeatherData;
  preferences: RiderPreferences;
  isDarkMode?: boolean;
  onDismiss?: () => void;
  activeTheme?: AccentTheme;
}

export const DailyForecastCard: React.FC<DailyForecastProps> = ({ 
  weather, 
  preferences,
  isDarkMode = true,
  onDismiss,
  activeTheme
}) => {
  const { daily } = weather;
  const { useImperial, minTemp, maxTemp, maxWind, maxRainChance } = preferences;

  const parseLocalDate = (dateStr: string) => {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    }
    return new Date(dateStr);
  };

  const getDayName = (dateStr: string, index: number) => {
    if (index === 0) return "Today";
    if (index === 1) return "Tomorrow";
    const date = parseLocalDate(dateStr);
    return date.toLocaleDateString([], { weekday: 'long' });
  };

  const getFormatDate = (dateStr: string) => {
    const date = parseLocalDate(dateStr);
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  // Weather icon mapping
  const getWeatherIcon = (code: number) => {
    if (code === 0) return <Icons.Sun className="w-5 h-5 text-amber-500" />;
    if (code >= 1 && code <= 3) return <Icons.CloudSun className="w-5 h-5 text-slate-400" />;
    if (code === 45 || code === 48) return <Icons.CloudFog className="w-5 h-5 text-slate-400" />;
    if (code >= 51 && code <= 57) return <Icons.CloudDrizzle className="w-5 h-5 text-sky-500" />;
    if (code >= 61 && code <= 67) return <Icons.CloudRain className="w-5 h-5 text-blue-500" />;
    if (code >= 71 && code <= 77) return <Icons.Snowflake className="w-5 h-5 text-sky-300" />;
    if (code >= 80 && code <= 82) return <Icons.CloudRainWind className="w-5 h-5 text-blue-500" />;
    if (code >= 95 && code <= 99) return <Icons.CloudLightning className="w-5 h-5 text-purple-500" />;
    return <Icons.Cloud className="w-5 h-5 text-slate-450" />;
  };

  return (
    <div 
      className={`border rounded-2xl p-6 shadow-xl relative transition-colors duration-200 ${
        isDarkMode ? "bg-slate-900 border-slate-800 text-slate-100" : "bg-white border-slate-150 text-slate-900"
      }`} 
      id="daily-forecast-panel"
    >
      {/* Dismiss button */}
      {onDismiss && (
        <button
          onClick={onDismiss}
          className={`absolute top-5 right-5 p-1.5 rounded-full transition-colors cursor-pointer z-10 ${
            isDarkMode 
              ? "text-slate-450 hover:text-slate-100 hover:bg-slate-800/40" 
              : "text-slate-500 hover:text-slate-900 hover:bg-slate-200/40"
          }`}
          title="Dismiss 7-Day Forecast"
          id="dismiss-daily-btn"
        >
          <Icons.X className="w-4 h-4" />
        </button>
      )}

      <div className={`flex items-center gap-3 border-b pb-5 mb-5 ${
        isDarkMode ? "border-slate-800" : "border-slate-100"
      }`}>
        <div className={`p-2.5 rounded-xl ${
          isDarkMode 
            ? `${activeTheme ? activeTheme.badgeBg : "bg-emerald-950"} ${activeTheme ? activeTheme.text : "text-emerald-400"}` 
            : `${activeTheme ? activeTheme.badgeBg : "bg-emerald-50"} ${activeTheme ? activeTheme.text : "text-emerald-700"}`
        }`}>
          <Icons.CalendarDays className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-semibold">7-Day Ride Conditions Outlook</h2>
          <p className={`text-xs ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>Weekly plan advisory indicators</p>
        </div>
      </div>

      <div className="space-y-3" id="daily-days-list">
        {daily.time.map((dateStr, idx) => {
          const dayName = getDayName(dateStr, idx);
          const dateLabel = getFormatDate(dateStr);
          const maxT = daily.temperatureMax[idx];
          const minT = daily.temperatureMin[idx];
          const windM = daily.windSpeedMax[idx];
          const rainP = daily.precipitationProbability[idx];
          const code = daily.weatherCode[idx];
          const details = getWeatherCodeDetails(code);

          // Suitability index logic (simple client heuristic fallback)
          const tooCold = minT < minTemp;
          const tooHot = maxT > maxTemp;
          const tooWindy = windM > maxWind;
          const tooRainy = rainP > maxRainChance;

          const isUnsuitable = tooCold || tooHot || tooWindy || tooRainy;
          const alertReasons: string[] = [];
          if (tooCold) alertReasons.push("Cold");
          if (tooHot) alertReasons.push("Hot");
          if (tooWindy) alertReasons.push("Windy");
          if (tooRainy) alertReasons.push("Wet");

          return (
            <div
              key={dateStr}
              className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all duration-150 ${
                isUnsuitable
                  ? isDarkMode 
                    ? "bg-slate-950/20 border-slate-800/40 opacity-75"
                    : "bg-rose-50/40 border-rose-100 opacity-80"
                  : isDarkMode
                    ? "bg-slate-950/50 border-slate-800 hover:border-slate-700/60"
                    : "bg-slate-50/60 border-slate-100 hover:border-slate-200"
              }`}
            >
              {/* Day identity */}
              <div className="flex items-center gap-3 min-w-[150px]">
                {getWeatherIcon(code)}
                <div>
                  <h4 className={`text-sm font-bold ${isDarkMode ? "text-slate-250" : "text-slate-900"}`}>{dayName}</h4>
                  <p className={`text-[10px] font-medium ${isDarkMode ? "text-slate-500" : "text-slate-450"}`}>{dateLabel}</p>
                </div>
              </div>

              {/* Weather Description badge */}
              <div className="sm:text-center text-left">
                <span className={`text-xs font-semibold px-2.5 py-1 rounded-lg border ${
                  isDarkMode 
                    ? "text-slate-350 bg-slate-900/60 border-slate-800/60" 
                    : "text-slate-700 bg-slate-100/70 border-slate-200/50"
                }`}>
                  {details.description}
                </span>
              </div>

              {/* Day Metrics */}
              <div className={`flex flex-wrap items-center gap-4 text-xs font-semibold ${isDarkMode ? "text-slate-400" : "text-slate-600"}`}>
                <div className="flex items-center gap-1 min-w-[70px]">
                  <Icons.Thermometer className="w-3.5 h-3.5 text-orange-400" />
                  <span className={isDarkMode ? "text-slate-200" : "text-slate-800"}>{formatTemp(maxT, useImperial)}</span>
                  <span className={`text-[10px] ${isDarkMode ? "text-slate-500" : "text-slate-400"}`}>/ {formatTemp(minT, useImperial)}</span>
                </div>

                <div className="flex items-center gap-1 min-w-[70px]">
                  <Icons.Wind className="w-3.5 h-3.5 text-teal-400" />
                  <span className={isDarkMode ? "text-slate-250" : "text-slate-800"}>{formatWind(windM, useImperial)}</span>
                </div>

                <div className="flex items-center gap-1 min-w-[55px]">
                  <Icons.CloudRain className="w-3.5 h-3.5 text-blue-500 animate-pulse" />
                  <span className={isDarkMode ? "text-slate-250" : "text-slate-850"}>{rainP}%</span>
                </div>
              </div>

              {/* Safety verdict flag */}
              <div className="sm:text-right text-left min-w-[100px]">
                {isUnsuitable ? (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-rose-500/10 border border-rose-500/20 rounded-lg text-[10px] uppercase font-bold text-rose-600 dark:text-rose-400">
                    <Icons.AlertTriangle className="w-3.5 h-3.5" />
                    <span>Marginal ({alertReasons.join("/")})</span>
                  </div>
                ) : (
                  <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 ${activeTheme ? activeTheme.badgeBg : "bg-emerald-500/10"} border ${activeTheme ? activeTheme.badgeBorder : "border-emerald-500/20"} rounded-lg text-[10px] uppercase font-bold ${activeTheme ? activeTheme.text : "text-emerald-600 dark:text-emerald-450"}`}>
                    <Icons.Check className="w-3.5 h-3.5 animate-bounce-slow" />
                    <span>Rideable</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
