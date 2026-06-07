import React from "react";
import { BikeStyle, RiderPreferences } from "../types";
import { DEFAULT_PREFERENCES } from "../utils";
import { Settings, Shield, Wind, Flame, CloudRain, RotateCcw } from "lucide-react";
import { AccentTheme } from "../theme";

interface RidingPreferencesProps {
  preferences: RiderPreferences;
  onPreferencesChange: (newPrefs: RiderPreferences) => void;
  isDarkMode?: boolean;
  activeTheme: AccentTheme;
}

export const RidingPreferences: React.FC<RidingPreferencesProps> = ({
  preferences,
  onPreferencesChange,
  isDarkMode = true,
  activeTheme,
}) => {
  const { bikeStyle, minTemp, maxTemp, maxWind, maxRainChance } = preferences;

  const handleStyleChange = (style: BikeStyle) => {
    const defaultForStyle = DEFAULT_PREFERENCES[style];
    onPreferencesChange({
      ...defaultForStyle,
    });
  };

  // Direct handlers for Fahrenheit and MPH values
  const handleMinTempChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    onPreferencesChange({ ...preferences, minTemp: Math.round(val) });
  };

  const handleMaxTempChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    onPreferencesChange({ ...preferences, maxTemp: Math.round(val) });
  };

  const handleMaxWindChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    onPreferencesChange({ ...preferences, maxWind: Math.round(val) });
  };

  const handleMaxRainChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    onPreferencesChange({ ...preferences, maxRainChance: val });
  };

  const handlePresetReset = () => {
    onPreferencesChange({
      ...DEFAULT_PREFERENCES[bikeStyle],
    });
  };

  // Stored values are already Fahrenheit and MPH!
  const displayMinTemp = minTemp;
  const displayMaxTemp = maxTemp;
  const displayMaxWind = maxWind;

  // Slider bounds for Fahrenheit and MPH
  const minTempLimit = 14;
  const maxTempLimit = 110;
  const windLimitMax = 40;

  return (
    <div 
      className={`border rounded-2xl p-6 shadow-xl transition-all duration-200 ${
        isDarkMode ? "bg-slate-900 border-slate-800 text-slate-100" : "bg-white border-slate-150 text-slate-900"
      }`} 
      id="preferences-panel"
    >
      <div className={`flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-5 mb-5 ${
        isDarkMode ? "border-slate-800" : "border-slate-100"
      }`}>
        <div className="flex items-center gap-3">
          <div className={`p-2.5 rounded-xl ${isDarkMode ? "bg-sky-950 text-sky-400" : "bg-sky-50 text-sky-600"}`}>
            <Settings className="w-5 h-5 animate-spin-slow" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-205">Rider Preferences</h2>
            <p className={`text-xs ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>Tailor climate tolerances to your cycling discipline</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Reset */}
          <button
            onClick={handlePresetReset}
            title="Reset preset tolerances"
            className={`p-1.5 rounded-lg transition-colors cursor-pointer border ${
              isDarkMode 
                ? "bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 border-slate-700" 
                : "bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-800 border-slate-200"
            }`}
            id="reset-preset-btn"
          >
            <RotateCcw className="w-4.5 h-4.5" />
          </button>
        </div>
      </div>

      {/* Tool Preset Section */}
      <div className="mb-6">
        <label className={`block text-[10px] font-bold uppercase tracking-widest mb-3 ${isDarkMode ? "text-slate-450" : "text-slate-500"}`}>
          Select Bike Type or Riding Style
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          {(['road', 'gravel', 'commute', 'casual', 'emtb'] as BikeStyle[]).map((style) => {
            const isSelected = bikeStyle === style;
            const styleLabel = style === 'emtb' ? "⚡ E-Bike" : style.charAt(0).toUpperCase() + style.slice(1);
            
            return (
              <button
                key={style}
                onClick={() => handleStyleChange(style)}
                className={`py-3 px-3 rounded-xl text-xs font-bold transition-all duration-205 border text-center cursor-pointer ${
                  isSelected
                    ? `${activeTheme.bg} border-transparent text-slate-950 font-extrabold shadow-lg`
                    : isDarkMode 
                      ? "bg-slate-850 hover:bg-slate-800 border-slate-800 text-slate-300"
                      : "bg-slate-50 hover:bg-slate-100 border-slate-100 text-slate-600"
                }`}
                id={`preset-tab-${style}`}
              >
                {styleLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Adjusters */}
      <div className="space-y-6">
        <label className={`block text-[10px] font-bold uppercase tracking-widest ${isDarkMode ? "text-slate-450" : "text-slate-500"}`}>
          Custom Ride Thresholds
        </label>

        {/* Min Temp */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm font-medium">
            <span className={`flex items-center gap-2 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
              <Shield className="w-4 h-4 text-sky-550" /> Minimum Temperature (°F)
            </span>
            <span className={`font-bold px-2 py-0.5 rounded border ${
              isDarkMode 
                ? "text-sky-400 bg-sky-950/40 border-sky-900/30" 
                : "text-sky-600 bg-sky-50 border-sky-100"
            }`}>
              {displayMinTemp}°F
            </span>
          </div>
          <input
            type="range"
            min={minTempLimit}
            max={maxTempLimit}
            value={displayMinTemp}
            onChange={handleMinTempChange}
            className={`w-full cursor-pointer h-1.5 bg-slate-205 dark:bg-slate-800 rounded-lg appearance-none ${activeTheme.accentClass}`}
            id="min-temp-slider"
          />
          <p className={`text-[10px] ${isDarkMode ? "text-slate-500" : "text-slate-450"}`}>Won't ride if colder than this. (Default: {DEFAULT_PREFERENCES[bikeStyle].minTemp}°F)</p>
        </div>

        {/* Max Temp */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm font-medium">
            <span className={`flex items-center gap-2 ${isDarkMode ? "text-slate-300" : "text-slate-705"}`}>
              <Flame className="w-4 h-4 text-orange-500" /> Maximum Temperature (°F)
            </span>
            <span className={`font-bold px-2 py-0.5 rounded border ${
              isDarkMode 
                ? "text-orange-405 bg-orange-950/40 border-orange-900/30" 
                : "text-orange-605 bg-orange-50 border-orange-100"
            }`}>
              {displayMaxTemp}°F
            </span>
          </div>
          <input
            type="range"
            min={minTempLimit}
            max={maxTempLimit}
            value={displayMaxTemp}
            onChange={handleMaxTempChange}
            className={`w-full cursor-pointer h-1.5 bg-slate-205 dark:bg-slate-800 rounded-lg appearance-none ${activeTheme.accentClass}`}
            id="max-temp-slider"
          />
          <p className={`text-[10px] ${isDarkMode ? "text-slate-500" : "text-slate-455"}`}>Won't ride if hotter than this. (Default: {DEFAULT_PREFERENCES[bikeStyle].maxTemp}°F)</p>
        </div>

        {/* Max Wind */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm font-medium">
            <span className={`flex items-center gap-2 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
              <Wind className="w-4 h-4 text-teal-555" /> Maximum Wind Speed (mph)
            </span>
            <span className={`font-bold px-2 py-0.5 rounded border ${
              isDarkMode 
                ? "text-teal-400 bg-teal-950/40 border-teal-900/30" 
                : "text-teal-605 bg-teal-50 border-teal-100"
            }`}>
              {displayMaxWind} mph
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={windLimitMax}
            value={displayMaxWind}
            onChange={handleMaxWindChange}
            className={`w-full cursor-pointer h-1.5 bg-slate-205 dark:bg-slate-800 rounded-lg appearance-none ${activeTheme.accentClass}`}
            id="max-wind-slider"
          />
          <p className={`text-[10px] ${isDarkMode ? "text-slate-500" : "text-slate-450"}`}>Won't ride in stronger winds. (Default: {DEFAULT_PREFERENCES[bikeStyle].maxWind} mph)</p>
        </div>

        {/* Max Rain */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm font-medium">
            <span className={`flex items-center gap-2 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
              <CloudRain className="w-4 h-4 text-blue-500" /> Maximum Rain Chance (%)
            </span>
            <span className={`font-bold px-2 py-0.5 rounded border ${
              isDarkMode 
                ? "text-blue-400 bg-blue-950/40 border-blue-900/30" 
                : "text-blue-600 bg-blue-55 border-blue-100"
            }`}>
              {maxRainChance}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={maxRainChance}
            onChange={handleMaxRainChange}
            className={`w-full cursor-pointer h-1.5 bg-slate-205 dark:bg-slate-800 rounded-lg appearance-none ${activeTheme.accentClass}`}
            id="max-rain-slider"
          />
          <p className={`text-[10px] ${isDarkMode ? "text-slate-500" : "text-slate-450"}`}>Won't ride if rain likelihood exceeds this. (Default: {DEFAULT_PREFERENCES[bikeStyle].maxRainChance}%)</p>
        </div>
      </div>
    </div>
  );
};
