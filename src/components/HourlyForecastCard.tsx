import React, { useState } from "react";
import { WeatherData, RiderPreferences } from "../types";
import { cToF, kmhToMph } from "../utils";
import { AccentTheme } from "../theme";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine, CartesianGrid } from "recharts";
import { Clock, Thermometer, Wind, CloudRain, CalendarDays, X } from "lucide-react";

interface HourlyForecastCardProps {
  weather: WeatherData;
  preferences: RiderPreferences;
  isDarkMode?: boolean;
  onDismiss?: () => void;
  activeTheme?: AccentTheme;
}

export const HourlyForecastCard: React.FC<HourlyForecastCardProps> = ({ 
  weather, 
  preferences,
  isDarkMode = true,
  onDismiss,
  activeTheme
}) => {
  const { hourly } = weather;
  const { useImperial, maxWind, minTemp, maxTemp, maxRainChance } = preferences;
  const [activeTab, setActiveTab] = useState<'temp' | 'wind' | 'rain'>('temp');

  const getThemeHex = () => {
    switch(activeTheme?.key) {
      case "violet": return "#a78bfa";
      case "sky": return "#38bdf8";
      case "amber": return "#fbbf24";
      case "rose": return "#fb7185";
      case "emerald":
      default:
        return "#34d399";
    }
  };
  const themeHex = getThemeHex();

  // Convert first 15 hours of weather data into chart-compatible objects
  const chartData = hourly.time.slice(0, 15).map((timeStr, idx) => {
    const d = new Date(timeStr);
    const hourString = d.toLocaleTimeString([], { hour: 'numeric', hour12: true });
    
    const rawTemp = hourly.temperature[idx];
    const rawApparent = hourly.apparentTemperature[idx];
    const rawWind = hourly.windSpeed[idx];
    
    return {
      hour: hourString,
      temp: useImperial ? Math.round(cToF(rawTemp)) : Math.round(rawTemp),
      apparent: useImperial ? Math.round(cToF(rawApparent)) : Math.round(rawApparent),
      wind: useImperial ? Math.round(kmhToMph(rawWind)) : Math.round(rawWind),
      rainChance: hourly.precipitationProbability[idx],
    };
  });

  // Limits converted for display
  const dispMaxWind = useImperial ? Math.round(kmhToMph(maxWind)) : maxWind;
  const dispMinTemp = useImperial ? Math.round(cToF(minTemp)) : minTemp;
  const dispMaxTemp = useImperial ? Math.round(cToF(maxTemp)) : maxTemp;

  // Custom Tooltip component for Recharts
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className={`border p-3.5 rounded-xl text-xs space-y-1.5 shadow-2xl ${
          isDarkMode ? "bg-slate-950/95 border-slate-800" : "bg-white border-slate-200 text-slate-800"
        }`}>
          <p className={`font-bold border-b pb-1 flex items-center gap-1.5 ${isDarkMode ? "text-slate-100 border-slate-900" : "text-slate-900 border-slate-100"}`}>
            <Clock className="w-3.5 h-3.5 text-emerald-500" /> {data.hour}
          </p>
          <p className="text-sky-500 flex items-center gap-1.5 font-semibold">
            <Thermometer className="w-3 h-3 text-sky-500" /> Temperature: <span className={isDarkMode ? "text-slate-100" : "text-slate-900"}>{data.temp}°{useImperial ? "F" : "C"}</span>
          </p>
          <p className={`pl-4.5 font-medium ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
            RealFeel: <span className={isDarkMode ? "text-slate-300" : "text-slate-700"}>{data.apparent}°{useImperial ? "F" : "C"}</span>
          </p>
          <p className="text-teal-500 flex items-center gap-1.5 font-semibold">
            <Wind className="w-3 h-3 text-teal-400" /> Wind speed: <span className={isDarkMode ? "text-slate-100" : "text-slate-900"}>{data.wind} {useImperial ? "mph" : "km/h"}</span>
          </p>
          <p className="text-blue-500 flex items-center gap-1.5 font-semibold">
            <CloudRain className="w-3 h-3 text-blue-400" /> Rain Chance: <span className={isDarkMode ? "text-slate-100" : "text-slate-900"}>{data.rainChance}%</span>
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div 
      className={`border rounded-2xl p-6 shadow-xl relative ${
        isDarkMode ? "bg-slate-900 border-slate-800 text-slate-100" : "bg-white border-slate-150 text-slate-900"
      }`} 
      id="hourly-forecast-panel"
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
          title="Dismiss Hourly forecast"
          id="dismiss-hourly-btn"
        >
          <X className="w-4 h-4" />
        </button>
      )}

      {/* Header and Controls */}
      <div className={`flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-5 mb-5 ${
        isDarkMode ? "border-slate-800" : "border-slate-100"
      }`}>
        <div className="flex items-center gap-3">
          <div className={`p-2.5 rounded-xl ${
            isDarkMode 
              ? `${activeTheme ? activeTheme.badgeBg : "bg-emerald-950"} ${activeTheme ? activeTheme.text : "text-emerald-400"}` 
              : `${activeTheme ? activeTheme.badgeBg : "bg-emerald-50"} ${activeTheme ? activeTheme.text : "text-emerald-700"}`
          }`}>
            <CalendarDays className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold">Hourly Cycling Conditions</h2>
            <p className={`text-xs ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>Micro-analysis of the next 15 hours</p>
          </div>
        </div>

        {/* Metric selection Tabs */}
        <div className={`flex p-1 rounded-xl border mr-6 ${
          isDarkMode ? "bg-slate-950 border-slate-800" : "bg-slate-100 border-slate-200"
        }`} id="hourly-metric-tabs">
          <button
            onClick={() => setActiveTab('temp')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors flex items-center gap-1.5 ${
              activeTab === 'temp' 
                ? `${activeTheme ? activeTheme.bg : "bg-emerald-500"} text-slate-950` 
                : isDarkMode ? "text-slate-400 hover:text-slate-200" : "text-slate-600 hover:text-slate-800"
            }`}
          >
            <Thermometer className="w-3.5 h-3.5" /> Temp
          </button>
          <button
            onClick={() => setActiveTab('wind')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors flex items-center gap-1.5 ${
              activeTab === 'wind' 
                ? `${activeTheme ? activeTheme.bg : "bg-emerald-500"} text-slate-950` 
                : isDarkMode ? "text-slate-400 hover:text-slate-200" : "text-slate-600 hover:text-slate-800"
            }`}
          >
            <Wind className="w-3.5 h-3.5" /> Wind
          </button>
          <button
            onClick={() => setActiveTab('rain')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors flex items-center gap-1.5 ${
              activeTab === 'rain' 
                ? `${activeTheme ? activeTheme.bg : "bg-emerald-500"} text-slate-950` 
                : isDarkMode ? "text-slate-400 hover:text-slate-200" : "text-slate-600 hover:text-slate-800"
            }`}
          >
            <CloudRain className="w-3.5 h-3.5" /> Rain
          </button>
        </div>
      </div>

      {/* Recharts chart representation */}
      <div className="h-64 md:h-72 w-full mt-2 select-none" id="hourly-recharts-container">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
            <defs>
              <linearGradient id="gradientTemp" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={themeHex} stopOpacity={0.3}/>
                <stop offset="95%" stopColor={themeHex} stopOpacity={0.0}/>
              </linearGradient>
              <linearGradient id="gradientWind" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#2dd4bf" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#2dd4bf" stopOpacity={0.0}/>
              </linearGradient>
              <linearGradient id="gradientRain" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0}/>
              </linearGradient>
            </defs>

            <CartesianGrid strokeDasharray="3 3" stroke={isDarkMode ? "#1e293b" : "#e2e8f0"} />
            <XAxis dataKey="hour" stroke={isDarkMode ? "#64748b" : "#94a3b8"} fontSize={11} tickLine={false} />
            
            {activeTab === 'temp' && (
              <>
                <YAxis stroke={isDarkMode ? "#64748b" : "#94a3b8"} fontSize={11} unit={`°`} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="temp" stroke={themeHex} fillOpacity={1} fill="url(#gradientTemp)" strokeWidth={2.5} name="Temperature" />
                <Area type="monotone" dataKey="apparent" stroke="#059669" strokeDasharray="5 5" fill="none" strokeWidth={1.5} name="Feels Like" />
                <ReferenceLine y={dispMinTemp} stroke="#f43f5e" strokeWidth={1.5} strokeDasharray="4 4" label={{ value: `Min Limit (${dispMinTemp}°)`, fill: '#f43f5e', position: 'top', fontSize: 9 }} />
                <ReferenceLine y={dispMaxTemp} stroke="#f97316" strokeWidth={1.5} strokeDasharray="4 4" label={{ value: `Max Limit (${dispMaxTemp}°)`, fill: '#f97316', position: 'bottom', fontSize: 9 }} />
              </>
            )}

            {activeTab === 'wind' && (
              <>
                <YAxis stroke={isDarkMode ? "#64748b" : "#94a3b8"} fontSize={11} unit={useImperial ? "m" : "k"} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="wind" stroke="#2dd4bf" fillOpacity={1} fill="url(#gradientWind)" strokeWidth={2.5} name="Wind Speed" />
                <ReferenceLine y={dispMaxWind} stroke="#ef4444" strokeWidth={1.5} strokeDasharray="4 4" label={{ value: `Wind Limit (${dispMaxWind})`, fill: '#ef4444', position: 'top', fontSize: 10 }} />
              </>
            )}

            {activeTab === 'rain' && (
              <>
                <YAxis stroke={isDarkMode ? "#64748b" : "#94a3b8"} fontSize={11} unit="%" domain={[0, 100]} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="rainChance" stroke="#3b82f6" fillOpacity={1} fill="url(#gradientRain)" strokeWidth={2.5} name="Rain Probability" />
                <ReferenceLine y={maxRainChance} stroke="#e11d48" strokeWidth={1.5} strokeDasharray="4 4" label={{ value: `Rain Threshold (${maxRainChance}%)`, fill: '#e11d48', position: 'top', fontSize: 10 }} />
              </>
            )}
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Hourly Quick Scroll Section */}
      <h3 className={`text-xs font-semibold uppercase tracking-widest mt-6 mb-3 ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>Hourly Metrics Glance</h3>
      <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
        {chartData.slice(0, 9).map((data, index) => {
          const isWindHigh = data.wind > dispMaxWind;
          const isRainHigh = data.rainChance > maxRainChance;
          const isTempCold = data.temp < dispMinTemp;
          const isTempHot = data.temp > dispMaxTemp;
          
          const isAlert = isWindHigh || isRainHigh || isTempCold || isTempHot;

          return (
            <div
              key={index}
              className={`flex-shrink-0 w-24 p-3 rounded-xl border flex flex-col items-center text-center transition-colors ${
                isAlert 
                  ? "bg-red-500/5 border-red-500/25 text-slate-850 dark:text-slate-200" 
                  : isDarkMode 
                    ? "bg-slate-950/40 border-slate-800 hover:border-slate-700 text-slate-200" 
                    : "bg-slate-50 border-slate-150 hover:border-slate-250 text-slate-850"
              }`}
            >
              <span className={`text-[10px] font-medium mb-1.5 ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>{data.hour}</span>
              <span className={`text-sm font-black ${isDarkMode ? "text-slate-100" : "text-slate-900"}`}>{data.temp}°</span>
              <span className={`text-[10px] font-semibold mt-1 ${isDarkMode ? "text-slate-500" : "text-slate-450"}`}>RF: {data.apparent}°</span>
              
              <div className={`flex gap-1.5 mt-2.5 pt-2.5 border-t w-full justify-center ${isDarkMode ? "border-slate-800/80" : "border-slate-200/65"}`}>
                <span className={`text-[9px] flex items-center gap-0.5 font-bold ${isWindHigh ? 'text-red-500' : 'text-teal-600 dark:text-teal-400'}`}>
                  🌬️{data.wind}
                </span>
                <span className={`text-[9px] flex items-center gap-0.5 font-bold ${isRainHigh ? 'text-red-500' : 'text-blue-600 dark:text-blue-400'}`}>
                  💧{data.rainChance}%
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
