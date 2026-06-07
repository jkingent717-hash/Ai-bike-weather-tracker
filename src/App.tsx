import React, { useState, useEffect } from "react";
import { WeatherData, RiderPreferences, GeminiRiderResponse, RiderProfile } from "./types";
import { DEFAULT_PREFERENCES, getWindDirectionLabel } from "./utils";
import { RidingPreferences } from "./components/RidingPreferences";
import { WeatherSummary } from "./components/WeatherSummary";
import { HourlyForecastCard } from "./components/HourlyForecastCard";
import { DailyForecastCard } from "./components/DailyForecastCard";
import { CompanionMap } from "./components/CompanionMap";
import { ACCENT_THEMES } from "./theme";
import { 
  Bike, 
  Navigation, 
  Search, 
  Sparkles, 
  MapPin, 
  AlertTriangle, 
  CloudSun, 
  Sun, 
  Moon, 
  Settings, 
  X, 
  TrendingUp, 
  Sliders, 
  Compass,
  Calendar,
  User,
  CheckCircle,
  HelpCircle,
  Clock,
  RefreshCw
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

type WidgetTab = "weather" | "limits" | "routes" | "extras" | "profile";

export default function App() {
  // Accent colors customization state (emerald, violet, sky, amber, rose)
  const [accentColor, setAccentColor] = useState<"emerald" | "violet" | "sky" | "amber" | "rose animate-pulse">(() => {
    const stored = localStorage.getItem("accentColor") as any;
    return (stored && ["emerald", "violet", "sky", "amber", "rose"].includes(stored)) ? stored : "emerald";
  });

  useEffect(() => {
    localStorage.setItem("accentColor", accentColor.replace(" animate-pulse", ""));
  }, [accentColor]);

  const activeTheme = ACCENT_THEMES[accentColor.replace(" animate-pulse", "")] || ACCENT_THEMES.emerald;

  // Custom Rider Profile state managed privately
  const [profile, setProfile] = useState<RiderProfile>(() => {
    const stored = localStorage.getItem("riderProfile");
    if (stored) {
      try {
        return JSON.parse(stored);
      } catch (e) {
        console.warn("Faulty profile read from localStorage. Resetting.");
      }
    }
    return {
      name: "",
      experienceLevel: "enthusiast",
      customNotes: "",
      bikeModel: "",
      clothingPreference: "",
      isRegistered: false
    };
  });

  useEffect(() => {
    localStorage.setItem("riderProfile", JSON.stringify(profile));
  }, [profile]);

  // Form scratch state for editing
  const [profileForm, setProfileForm] = useState<RiderProfile>(profile);

  // Sync form scratch state when saved profile changes
  useEffect(() => {
    setProfileForm(profile);
  }, [profile]);

  // Weather location states
  const [cityQuery, setCityQuery] = useState("");
  const [geocodingResults, setGeocodingResults] = useState<any[]>([]);
  const [showGeocodingList, setShowGeocodingList] = useState(false);
  const [weatherData, setWeatherData] = useState<WeatherData | null>(null);
  const [lastAttemptedLocation, setLastAttemptedLocation] = useState<{lat: number; lon: number; name: string} | null>(() => {
    return { lat: 37.7749, lon: -122.4194, name: "San Francisco, CA" };
  });
  
  // Custom tolerances and preferences state
  const [preferences, setPreferences] = useState<RiderPreferences>(DEFAULT_PREFERENCES.road);
  
  // Active widget tab
  const [activeTab, setActiveTab] = useState<WidgetTab>("weather");

  // Gemini AI Coach state
  const [riderResponse, setRiderResponse] = useState<GeminiRiderResponse | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  
  // App-level loader & geolocator states
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [appError, setAppError] = useState<string | null>(null);
  const [geolocating, setGeolocating] = useState(false);

  // Extras toggle state
  const [extrasSubTab, setExtrasSubTab] = useState<"hourly" | "daily">("hourly");

  // Dynamic light/dark theme states
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    const stored = localStorage.getItem("theme");
    return stored !== "light"; // Default to dark slate mode
  });

  // Storing configurations
  useEffect(() => {
    localStorage.setItem("theme", isDarkMode ? "dark" : "light");
  }, [isDarkMode]);

  // Load location automatically on first start using Geolocator GPS
  useEffect(() => {
    let fallbackTimer = setTimeout(() => {
      console.warn("GPS timeout on mount. Falling back to San Francisco, CA.");
      fetchWeatherAndAnalyze(37.7749, -122.4194, "San Francisco, CA");
    }, 4500);

    if (navigator.geolocation) {
      setGeolocating(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          clearTimeout(fallbackTimer);
          const lat = pos.coords.latitude;
          const lon = pos.coords.longitude;
          fetchWeatherAndAnalyze(lat, lon, "Your Location");
          setGeolocating(false);
        },
        (err) => {
          clearTimeout(fallbackTimer);
          console.warn("GPS failed on load:", err);
          fetchWeatherAndAnalyze(37.7749, -122.4194, "San Francisco, CA");
          setGeolocating(false);
        },
        { timeout: 4000, enableHighAccuracy: false }
      );
    } else {
      clearTimeout(fallbackTimer);
      fetchWeatherAndAnalyze(37.7749, -122.4194, "San Francisco, CA");
    }
  }, []);

  // Fetch coordinates & dispatch Gemini Coach pipeline
  const fetchWeatherAndAnalyze = async (lat: number, lon: number, cityName: string) => {
    setLastAttemptedLocation({ lat, lon, name: cityName });
    setWeatherLoading(true);
    setAppError(null);
    setAiError(null);
    setShowGeocodingList(false);
    
    try {
      const weatherRes = await fetch(`/api/weather?lat=${lat}&lon=${lon}&city=${encodeURIComponent(cityName)}`);
      if (!weatherRes.ok) {
        throw new Error("Failed to pull meteorology forecasts from Open-Meteo proxy");
      }
      const weather: WeatherData = await weatherRes.json();
      if (!weather) throw new Error("Faulty weather stream fetched from server");
      
      setWeatherData(weather);
      
      // Prompt automatic AI Analysis for user preferences
      await triggerAIAnalysis(weather, preferences);
    } catch (err: any) {
      console.error(err);
      setAppError(err.message || "Failed to fetch weather metrics");
    } finally {
      setWeatherLoading(false);
    }
  };

  // Dispatch analysis requests server-side
  const triggerAIAnalysis = async (weather: WeatherData, prefs: RiderPreferences, customProfile?: RiderProfile) => {
    setAiLoading(true);
    setAiError(null);
    try {
      const activeProfile = customProfile !== undefined ? customProfile : profile;
      const mergedPrefs: RiderPreferences = {
        ...prefs,
        profile: activeProfile && activeProfile.isRegistered ? activeProfile : undefined
      };

      const gRes = await fetch("/api/riding-analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ weather, preferences: mergedPrefs }),
      });
      
      if (!gRes.ok) {
        const errJson = await gRes.json().catch(() => ({}));
        throw new Error(errJson.error || "Unable to consult Gemini AI Riding Coach");
      }
      
      const analysis: GeminiRiderResponse = await gRes.json();
      setRiderResponse(analysis);
    } catch (err: any) {
      console.error(err);
      setAiError(err.message || "Consultation with AI Coach offline. Utilizing local criteria rule calculation.");
    } finally {
      setAiLoading(false);
    }
  };

  // Trigger manual recalculated evaluation on preferences modification
  const handlePreferencesRecalculate = (customPrefs?: any, customProfile?: any) => {
    // Defend against React SyntheticEvent or other objects passed from onClick triggers
    const hasValidPrefs = customPrefs && typeof customPrefs === "object" && ("bikeStyle" in customPrefs || "minTemp" in customPrefs);
    const actualPrefs = hasValidPrefs ? customPrefs : preferences;

    const hasValidProfile = customProfile && typeof customProfile === "object" && "isRegistered" in customProfile;
    const actualProfile = hasValidProfile ? customProfile : profile;

    if (weatherData) {
      triggerAIAnalysis(weatherData, actualPrefs, actualProfile);
      // Auto switch back to the main "Coach" tab so the user sees progress and results instantly!
      setActiveTab("weather");
    } else {
      const targetLoc = lastAttemptedLocation || { lat: 37.7749, lon: -122.4194, name: "San Francisco, CA" };
      fetchWeatherAndAnalyze(targetLoc.lat, targetLoc.lon, targetLoc.name);
      setActiveTab("weather");
    }
  };

  // Autocomplete suggestions search handler
  const handleSearchChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setCityQuery(val);
    
    if (val.trim().length > 2) {
      try {
        const res = await fetch(`/api/geocoding?query=${encodeURIComponent(val)}`);
        if (res.ok) {
          const data = await res.json();
          setGeocodingResults(data.results || []);
          setShowGeocodingList(true);
        }
      } catch (err) {
        console.error("Geocoding fetch error:", err);
      }
    } else {
      setGeocodingResults([]);
      setShowGeocodingList(false);
    }
  };

  const handleSelectLocation = (place: any) => {
    const name = [place.name, place.admin1, place.country].filter(Boolean).join(", ");
    setCityQuery(name);
    fetchWeatherAndAnalyze(place.latitude, place.longitude, name);
  };

  // Geolocation trigger using GPS
  const handleDetectGPS = () => {
    if (!navigator.geolocation) {
      setAppError("Browser does not support geolocation capabilities");
      return;
    }

    setGeolocating(true);
    setAppError(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        fetchWeatherAndAnalyze(lat, lon, "Your GPS Location");
        setGeolocating(false);
      },
      (err) => {
        console.error("GPS position coordinate error:", err);
        setAppError("Unable to access GPS coordinates. Make sure browser location permissions are granted.");
        setGeolocating(false);
      },
      { timeout: 7000 }
    );
  };

  // Determine dynamic weather gradient for background atmosphere
  const getAtmosphericBackdrop = () => {
    if (!weatherData) return "from-slate-900 to-slate-950";
    const code = weatherData.current.weatherCode;
    // Clear/Sunny
    if (code === 0) {
      return isDarkMode 
        ? "bg-linear-to-b from-amber-950/20 via-slate-950 to-slate-950" 
        : "bg-linear-to-b from-amber-50 to-emerald-50/10";
    }
    // Cloudy/Overcast
    if (code >= 1 && code <= 3) {
      return isDarkMode
        ? "bg-linear-to-b from-slate-900/40 via-slate-950 to-slate-950"
        : "bg-linear-to-b from-slate-100 to-slate-50";
    }
    // Rain/Drizzle
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
      return isDarkMode
        ? "bg-linear-to-b from-sky-950/30 via-slate-950 to-slate-950"
        : "bg-linear-to-b from-sky-100/35 via-slate-50 to-slate-50";
    }
    // Stormy
    if (code >= 95) {
      return isDarkMode
        ? "bg-linear-to-b from-purple-950/25 via-slate-950 to-slate-950"
        : "bg-linear-to-b from-purple-100/20 via-slate-50 to-slate-50";
    }
    // Default
    return isDarkMode ? "from-slate-900 to-slate-950" : "from-slate-50 to-slate-100";
  };

  return (
    <div className={`min-h-screen py-8 px-4 flex flex-col items-center justify-center transition-colors duration-300 font-sans ${getAtmosphericBackdrop()} ${
      isDarkMode ? "text-slate-100" : "text-slate-905"
    }`}>
      
      {/* 1. Header Branded logo element inside background page margins */}
      <div className="mb-6 text-center select-none animate-fade-in">
        <div className="inline-flex items-center gap-2.5 px-4.5 py-2.5 rounded-2xl bg-white/5 dark:bg-slate-900/30 border border-slate-205 dark:border-slate-800 backdrop-blur-md shadow-xs">
          <div className={`p-2 ${activeTheme.bg} rounded-xl text-slate-950 shadow-md`}>
            <Bike className="w-4 h-4 animate-bounce-slow" />
          </div>
          <div className="text-left">
            <h1 className="text-sm font-black tracking-tight leading-none text-slate-850 dark:text-slate-100">
              Cyclist Climate Co-Pilot
            </h1>
            <p className={`text-[9px] uppercase font-bold tracking-widest ${activeTheme.text} mt-1 leading-none`}>
              Aesthetic Smart Widget
            </p>
          </div>
        </div>
      </div>

      {/* 2. Main High-Density Smart Widget Container */}
      <div 
        className={`w-full max-w-lg rounded-[2.25rem] border overflow-hidden backdrop-blur-xl transition-all duration-300 shadow-2xl ${
          isDarkMode 
            ? "bg-slate-950/80 border-slate-850 shadow-slate-950/80" 
            : "bg-white/95 border-slate-200 shadow-slate-200/50"
        }`}
        id="cyclist-smart-widget"
      >
        
        {/* Top interactive toolbar of the Widget */}
        <div className={`px-5 py-4 border-b flex items-center justify-between gap-3 ${
          isDarkMode ? "border-slate-850/80 bg-slate-950/20" : "border-slate-150 bg-slate-50/50"
        }`}>
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-slate-400">
            <Sparkles className={`w-4 h-4 animate-pulse ${activeTheme.text}`} />
            <span>Smart Companion</span>
          </div>

          <div className="flex items-center gap-3">
            {/* Swatches selector */}
            <div className="flex items-center gap-1.5 bg-slate-950/20 dark:bg-slate-950/40 p-1.5 rounded-full border border-slate-150 dark:border-slate-850 leading-none">
              {(["emerald", "violet", "sky", "amber", "rose"] as const).map((colorKey) => {
                const isSelected = accentColor.replace(" animate-pulse", "") === colorKey;
                const swatchBgColors = {
                  emerald: "bg-emerald-500",
                  violet: "bg-purple-600",
                  sky: "bg-sky-500",
                  amber: "bg-amber-500",
                  rose: "bg-rose-500",
                };
                return (
                  <button
                    key={colorKey}
                    onClick={() => {
                      setAccentColor(colorKey);
                      // Add temporary animation pulse trigger
                      setAccentColor(colorKey + " animate-pulse" as any);
                      setTimeout(() => setAccentColor(colorKey), 650);
                    }}
                    className={`w-3.5 h-3.5 rounded-full cursor-pointer transition-all duration-200 ${swatchBgColors[colorKey]} hover:scale-120 ${
                      isSelected ? "ring-2 ring-slate-400 dark:ring-slate-100 ring-offset-1 dark:ring-offset-slate-950 scale-110" : "opacity-75"
                    }`}
                    title={`Theme: ${colorKey}`}
                  />
                );
              })}
            </div>

            {/* Locate GPS */}
            <button
              onClick={handleDetectGPS}
              disabled={geolocating}
              className={`p-2 rounded-xl border transition-all cursor-pointer ${
                isDarkMode 
                  ? "bg-slate-900 hover:bg-slate-800 border-slate-800 text-slate-300" 
                  : "bg-white hover:bg-slate-50 border-slate-200 text-slate-700 shadow-xs"
              }`}
              title="Locate via GPS"
            >
              <Navigation className={`w-3.5 h-3.5 ${geolocating ? `animate-spin ${activeTheme.text}` : ""}`} />
            </button>

            {/* Dark Mode toggle styled as simple indicator */}
            <button
              onClick={() => setIsDarkMode(!isDarkMode)}
              className={`p-2 rounded-xl border transition-all cursor-pointer ${
                isDarkMode 
                  ? "bg-slate-900 hover:bg-slate-800 border-slate-800 text-amber-500" 
                  : "bg-white hover:bg-slate-50 border-slate-200 text-slate-600 shadow-xs"
              }`}
              title="Toggle theme mode"
            >
              {isDarkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Input weather query search bar inside Widget workspace */}
        <div className={`p-4 border-b relative ${
          isDarkMode ? "border-slate-850 bg-slate-900/10" : "border-slate-150 bg-slate-50/20"
        }`}>
          <div className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border transition-all ${
            isDarkMode 
              ? `bg-slate-950 border-slate-850 ${activeTheme.borderFocus}` 
              : `bg-white border-slate-200 shadow-xs ${activeTheme.borderFocus}`
          }`}>
            <Search className="w-4 h-4 text-slate-450" />
            <input
              type="text"
              placeholder="Search cycling city (e.g. San Francisco, Austin, Paris...)"
              value={cityQuery}
              onChange={handleSearchChange}
              onFocus={() => { if (geocodingResults.length > 0) setShowGeocodingList(true); }}
              className="bg-transparent text-xs font-semibold focus:outline-none w-full animate-fade-in"
            />
            {weatherLoading && (
              <div className={`w-4.5 h-4.5 border-2 border-slate-800 rounded-full animate-spin border-t-transparent ${activeTheme.text}`} style={{ borderColor: "transparent", borderTopColor: "currentColor", borderStyle: "solid", borderLeft: "2px solid" }} />
            )}
          </div>

          {/* Autocomplete suggestions overlay list inside widget */}
          {showGeocodingList && geocodingResults.length > 0 && (
            <div className={`absolute top-full left-4 right-4 mt-1.5 border rounded-xl shadow-2xl z-50 overflow-hidden divide-y max-h-48 overflow-y-auto ${
              isDarkMode 
                ? "bg-slate-950 border-slate-800 divide-slate-850" 
                : "bg-white border-slate-200 divide-slate-100"
            }`}>
              {geocodingResults.map((place) => (
                <button
                  key={place.id}
                  onClick={() => handleSelectLocation(place)}
                  className={`w-full text-left px-3.5 py-2.5 text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors ${
                    isDarkMode 
                      ? "text-slate-300 hover:bg-slate-900 hover:text-slate-100" 
                      : "text-slate-700 hover:bg-slate-50 hover:text-slate-905"
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <MapPin className="w-3.5 h-3.5 text-slate-405 flex-shrink-0" />
                    <span className="truncate">{place.name}, {place.admin1 ? `${place.admin1}, ` : ""}{place.country}</span>
                  </span>
                  <span className={`text-[8.5px] font-black uppercase flex-shrink-0 pl-2 ${activeTheme.text}`}>
                    Forecast
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Global Weather App Errors message inside Widget space */}
        {appError && (
          <div className="p-3 bg-rose-500/5 text-rose-500 text-xs border-b border-rose-500/10 flex flex-col gap-2 transition-all duration-300">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 flex-shrink-0 text-rose-500 mt-0.5" />
              <span className="flex-1 font-semibold">{appError}</span>
              <button 
                onClick={() => setAppError(null)}
                className="text-[10px] font-black uppercase text-slate-400 hover:text-slate-100 px-1 cursor-pointer"
                title="Dismiss error message"
              >
                ✕
              </button>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  const targetLoc = lastAttemptedLocation || { lat: 37.7749, lon: -122.4194, name: "San Francisco, CA" };
                  fetchWeatherAndAnalyze(targetLoc.lat, targetLoc.lon, targetLoc.name);
                }}
                className={`px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-500 font-extrabold text-[9px] uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-all active:scale-95`}
              >
                <RefreshCw className="w-3 h-3 animate-pulse" />
                <span>Retry Connection</span>
              </button>
              <button
                onClick={() => {
                  setAppError(null);
                  fetchWeatherAndAnalyze(37.7749, -122.4194, "San Francisco, CA");
                }}
                className={`px-3 py-1.5 rounded-lg bg-slate-500/10 hover:bg-slate-500/20 border border-slate-500/20 text-slate-400 hover:text-slate-300 font-bold text-[9px] uppercase tracking-wider cursor-pointer transition-all`}
              >
                Reset to SF
              </button>
            </div>
          </div>
        )}

        {/* Dynamic Nav Tabs within the Widget Frame */}
        <div className="grid grid-cols-5 p-1 border-b leading-none border-slate-200 dark:border-slate-850 bg-slate-50/50 dark:bg-slate-955/40" id="widget-nav-tabs">
          {[
            { id: "weather", label: "🌦️ Coach", icon: CloudSun },
            { id: "limits", label: "📐 Limits", icon: Sliders },
            { id: "routes", label: "🗺️ Routes", icon: Compass },
            { id: "extras", label: "📈 Charts", icon: TrendingUp },
            { id: "profile", label: "👤 Account", icon: User }
          ].map((tab) => {
            const isSelected = activeTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as WidgetTab)}
                className={`py-3 text-[10px] font-extrabold uppercase tracking-wider flex flex-col sm:flex-row items-center justify-center gap-1 cursor-pointer transition-all rounded-xl ${
                  isSelected
                    ? isDarkMode 
                      ? `bg-slate-900 border border-slate-800/80 ${activeTheme.text} shadow-inner`
                      : `bg-white border border-slate-150 ${activeTheme.text} shadow-xs`
                    : isDarkMode ? "text-slate-400 hover:text-slate-200" : "text-slate-650 hover:text-slate-900"
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isSelected ? activeTheme.text : "text-slate-400"}`} />
                <span>{tab.label.split(" ").slice(1).join(" ")}</span>
              </button>
            );
          })}
        </div>

        {/* Tab content displays - with smooth motion fade transitions */}
        <div className="p-4 sm:p-5" id="widget-body-canvas">
          {weatherLoading ? (
            <div className="py-16 text-center flex flex-col justify-center items-center">
              <div className={`w-10 h-10 border-4 border-slate-800 rounded-full animate-spin mb-4 border-t-transparent ${activeTheme.text}`} style={{ borderColor: "#1e293b", borderTopColor: "currentColor" }} />
              <div className="text-xs font-black text-slate-400 uppercase tracking-widest animate-pulse">
                Syncing local meteorology...
              </div>
            </div>
          ) : weatherData ? (
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.18 }}
              >
                
                {/* A. Live weather and AI Summary Verdict in the same card */}
                {activeTab === "weather" && (
                  <WeatherSummary
                    weather={weatherData}
                    preferences={preferences}
                    isDarkMode={isDarkMode}
                    assessment={riderResponse}
                    aiLoading={aiLoading}
                    aiError={aiError}
                    onRefreshAI={() => handlePreferencesRecalculate()}
                    activeTheme={activeTheme}
                    onNavigateTab={(tab) => setActiveTab(tab)}
                  />
                )}

                {/* C. Comfort settings parameters changed inside widget tab */}
                {activeTab === "limits" && (
                  <div className="space-y-4">
                    <RidingPreferences
                      preferences={preferences}
                      onPreferencesChange={(updated) => setPreferences(updated)}
                      isDarkMode={isDarkMode}
                      activeTheme={activeTheme}
                    />
                    <button
                      onClick={() => handlePreferencesRecalculate()}
                      className={`w-full py-3.5 rounded-2xl ${activeTheme.bg} ${activeTheme.bgHover} text-slate-950 font-black tracking-wide text-xs uppercase flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg`}
                      id="save-preferences-comfort-btn"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>Re-Analyze Ride Comfort Now</span>
                    </button>
                  </div>
                )}

                {/* E. GPX Companion Maps & Strava Heatmap Integration */}
                {activeTab === "routes" && (
                  <CompanionMap
                    weather={weatherData}
                    activeTheme={activeTheme}
                    isDarkMode={isDarkMode}
                  />
                )}

                {/* D. Forecast Extras micro-details */}
                {activeTab === "extras" && (
                  <div className="space-y-4 animate-fade-in">
                    {/* Compact Inner Sub-Tabs */}
                    <div className="flex gap-1 p-1 bg-slate-950/20 dark:bg-slate-955/60 border dark:border-slate-850 rounded-xl">
                      <button
                        onClick={() => setExtrasSubTab("hourly")}
                        className={`flex-1 py-1.5 rounded-lg text-[9.5px] uppercase font-black cursor-pointer transition-colors flex items-center justify-center gap-1 ${
                          extrasSubTab === "hourly"
                            ? `${activeTheme.bg} text-slate-950 font-black`
                            : isDarkMode ? "text-slate-400 hover:text-slate-200" : "text-slate-600 hover:text-slate-850"
                        }`}
                      >
                        ⏱️ Hourly Charts
                      </button>
                      <button
                        onClick={() => setExtrasSubTab("daily")}
                        className={`flex-1 py-1.5 rounded-lg text-[9.5px] uppercase font-black cursor-pointer transition-colors flex items-center justify-center gap-1 ${
                          extrasSubTab === "daily"
                            ? `${activeTheme.bg} text-slate-950 font-black`
                            : isDarkMode ? "text-slate-400 hover:text-slate-200" : "text-slate-600 hover:text-slate-850"
                        }`}
                      >
                        🗓️ 7-Day Outlook
                      </button>
                    </div>

                    <div>
                      {extrasSubTab === "hourly" ? (
                        <HourlyForecastCard
                          weather={weatherData}
                          preferences={preferences}
                          isDarkMode={isDarkMode}
                          activeTheme={activeTheme}
                        />
                      ) : (
                        <DailyForecastCard
                          weather={weatherData}
                          preferences={preferences}
                          isDarkMode={isDarkMode}
                          activeTheme={activeTheme}
                        />
                      )}
                    </div>

                    {/* Quick safety warning indicators section */}
                    <div className={`p-4 rounded-2xl border ${isDarkMode ? "bg-slate-950/40 border-slate-850" : "bg-slate-50 border-slate-150"}`}>
                      <span className="text-[9px] font-black uppercase text-rose-500 tracking-wider flex items-center gap-1 mb-2">
                        <AlertTriangle className="w-3.5 h-3.5 text-rose-500" /> Terrain Warnings List
                      </span>
                      {riderResponse?.safetyWarnings && riderResponse.safetyWarnings.length > 0 ? (
                        <ul className="space-y-1.5 text-[10px] font-medium leading-relaxed dark:text-slate-300">
                          {riderResponse.safetyWarnings.slice(0, 3).map((w, i) => (
                            <li key={i} className="flex items-start gap-1.5 text-slate-705 dark:text-slate-200">
                              <span className={`font-black uppercase ${activeTheme.text}`}>•</span>
                              <span>{w}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-[10px] italic text-slate-500">No active severe winds, wet roads, or freeze warnings detected.</p>
                      )}
                    </div>

                  </div>
                )}

                {/* E. Custom User Rider Account Section */}
                {activeTab === "profile" && (
                  <div className="space-y-5 animate-fade-in">
                    <div className="space-y-1">
                      <h2 className="text-sm font-black uppercase tracking-wider text-slate-705 dark:text-slate-200 flex items-center gap-2">
                        <User className="w-4 h-4 text-slate-500" />
                        <span>Rider AI Customization Account</span>
                      </h2>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed">
                        Share custom details with your AI Coach to get highly personalized apparel guidelines, ride safety assessments, and tailored comments. This profile stays privately in your browser's local storage.
                      </p>
                    </div>

                    <div className="space-y-4">
                      {/* Name & Bike Model */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-450">
                            First Name / Nickname
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. Alex"
                            value={profileForm.name}
                            onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                            className={`w-full px-3 py-2.5 rounded-xl text-xs font-semibold border ${
                              isDarkMode 
                                ? "bg-slate-900 border-slate-800 text-slate-200 focus:border-slate-700" 
                                : "bg-slate-50 border-slate-200 text-slate-800 focus:border-slate-400"
                            } outline-none focus:ring-1 focus:ring-slate-400`}
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-450">
                            Your Bicycle (Model & Type)
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. Specialized Velo or Gravel Bike"
                            value={profileForm.bikeModel}
                            onChange={(e) => setProfileForm({ ...profileForm, bikeModel: e.target.value })}
                            className={`w-full px-3 py-2.5 rounded-xl text-xs font-semibold border ${
                              isDarkMode 
                                ? "bg-slate-900 border-slate-800 text-slate-200 focus:border-slate-700" 
                                : "bg-slate-50 border-slate-200 text-slate-800 focus:border-slate-400"
                            } outline-none focus:ring-1 focus:ring-slate-400`}
                          />
                        </div>
                      </div>

                      {/* Experience Level Card Grid */}
                      <div className="space-y-2">
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-450">
                          Riding Experience & Intensity Level
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          {[
                            {
                              id: "casual",
                              name: "Casual Style",
                              desc: "Prefers relaxed speeds, maximum wind protection, and layered warm comfort.",
                            },
                            {
                              id: "enthusiast",
                              name: "Enthusiast",
                              desc: "Standard metric tolerances, wind speeds resistance, and technical gear hints.",
                            },
                            {
                              id: "racer",
                              name: "Racer Focus",
                              desc: "Aerodynamics advice, high intense effort apparel, and minimalist warnings.",
                            },
                          ].map((level) => {
                            const isChosen = profileForm.experienceLevel === level.id;
                            return (
                              <button
                                key={level.id}
                                type="button"
                                onClick={() => setProfileForm({ ...profileForm, experienceLevel: level.id as any })}
                                className={`p-3 rounded-xl border text-left cursor-pointer transition-all duration-200 ${
                                  isChosen
                                    ? `${activeTheme.bg} text-slate-950 font-black border-transparent shadow-md`
                                    : isDarkMode
                                      ? "bg-slate-900 border-slate-800 hover:bg-slate-850 text-slate-300"
                                      : "bg-slate-50 border-slate-150 hover:bg-slate-100 text-slate-755"
                                }`}
                              >
                                <span className="block text-[11px] font-black uppercase tracking-wider mb-1 flex items-center justify-between">
                                  <span>{level.name}</span>
                                  {isChosen && <CheckCircle className="w-3.5 h-3.5 text-slate-950 flex-shrink-0" />}
                                </span>
                                <span className={`block text-[9px] leading-snug ${isChosen ? "text-slate-800 font-medium" : "text-slate-500"}`}>
                                  {level.desc}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Custom ride notes / coaching guidelines */}
                      <div className="space-y-2">
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-455">
                          Personal Coaching Directives & Goals
                        </label>
                        <textarea
                          rows={2.5}
                          placeholder="e.g. Always wears reflective vests, recovering from knee injury, trying to skip muddy gravel roads, active night commuter..."
                          value={profileForm.customNotes}
                          onChange={(e) => setProfileForm({ ...profileForm, customNotes: e.target.value })}
                          className={`w-full px-3 py-2 rounded-xl text-xs font-semibold border resize-none ${
                            isDarkMode 
                              ? "bg-slate-900 border-slate-800 text-slate-200 focus:border-slate-700" 
                              : "bg-slate-50 border-slate-200 text-slate-800 focus:border-slate-400"
                          } outline-none focus:ring-1 focus:ring-slate-400`}
                        />
                      </div>

                      {/* Controls */}
                      <div className="flex flex-col sm:flex-row gap-2 pt-2">
                        <button
                          onClick={() => {
                            const updatedProfile = { ...profileForm, isRegistered: true };
                            setProfile(updatedProfile);
                            handlePreferencesRecalculate(preferences, updatedProfile);
                            setActiveTab("weather");
                          }}
                          className={`flex-1 py-3.5 rounded-2xl ${activeTheme.bg} ${activeTheme.bgHover} text-slate-950 font-black tracking-wide text-xs uppercase flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg`}
                        >
                          <Sparkles className="w-4 h-4" />
                          <span>Save & Personalize My AI Coach ⚡</span>
                        </button>

                        {profile.isRegistered && (
                          <button
                            onClick={() => {
                              const clearedProfile = {
                                name: "",
                                experienceLevel: "enthusiast" as const,
                                customNotes: "",
                                bikeModel: "",
                                clothingPreference: "",
                                isRegistered: false
                              };
                              setProfile(clearedProfile);
                              setProfileForm(clearedProfile);
                              handlePreferencesRecalculate(preferences, clearedProfile);
                              setActiveTab("weather");
                            }}
                            className={`px-4 py-3.5 rounded-2xl font-black text-xs uppercase tracking-wider border cursor-pointer transition-colors ${
                              isDarkMode
                                ? "border-slate-800 text-slate-400 hover:bg-slate-900 hover:text-slate-200"
                                : "border-slate-200 text-slate-505 hover:bg-slate-100 hover:text-slate-800"
                            }`}
                          >
                            Reset Profile
                          </button>
                        )}
                      </div>

                    </div>
                  </div>
                )}

              </motion.div>
            </AnimatePresence>
          ) : (
            <div className="py-20 text-center flex flex-col items-center justify-center">
              <Bike className="w-8 h-8 text-neutral-450 animate-pulse mb-3" />
              <div className="text-xs font-bold text-neutral-500">
                Pending Weather Destination.
              </div>
            </div>
          )}
        </div>

      </div>

    </div>
  );
}
