import React, { useState } from "react";
import { WeatherData } from "../types";
import { AccentTheme } from "../theme";
import { 
  Compass, 
  Wrench, 
  Coffee, 
  Navigation, 
  ExternalLink, 
  MapPin,
  Map,
  Route,
  Activity,
  ChevronRight
} from "lucide-react";

interface CompanionMapProps {
  weather: WeatherData;
  activeTheme: AccentTheme;
  isDarkMode?: boolean;
}

interface BikePath {
  name: string;
  distance: string;
  surface: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  description: string;
}

const CURATED_PATHS: Record<string, BikePath[]> = {
  seattle: [
    { name: "Burke-Gilman Trail", distance: "27 mi / 43 km", surface: "Paved Smooth", difficulty: "Beginner", description: "Scenic multi-use trail following Lake Washington with wonderful shoreline vistas." },
    { name: "Sammamish River Trail", distance: "10.1 mi / 16 km", surface: "Paved Flat", difficulty: "Beginner", description: "Tranquil flat corridor winding past wineries, pastures, and wooded river banks." },
    { name: "Alki Trail", distance: "12 mi / 19 km", surface: "Paved Bypass", difficulty: "Beginner", description: "Stunning flat waterfront route with spectacular views of the Seattle skyline." },
    { name: "Green Lake Park Loop", distance: "2.8 mi / 4.5 km", surface: "Paved Pathway", difficulty: "Beginner", description: "Lively inner-city parkway loop, perfect for quick casual recovery cycling." }
  ],
  "san francisco": [
    { name: "Golden Gate Park Loop", distance: "7.5 mi / 12 km", surface: "Paved Car-Free", difficulty: "Beginner", description: "Gorgeous car-free park avenues past redwoods, gardens, and bison paddocks." },
    { name: "Golden Gate Sausalito Route", distance: "9.2 mi / 15 km", surface: "Paved / Road", difficulty: "Intermediate", description: "Iconic ocean ride crossing Golden Gate Bridge with a spectacular seaside run down into Sausalito." },
    { name: "San Francisco Bay Trail", distance: "15 mi / 24 km", surface: "Paved & Gravel", difficulty: "Beginner", description: "Flat, breezy bayside path with spectacular shoreline bird watching & bridges." },
    { name: "Butterlap Route Presidio", distance: "6.5 mi / 10.5 km", surface: "Paved / Hilly", difficulty: "Intermediate", description: "Breathtaking coastal forest road following the rugged Presidio hills." }
  ],
  austin: [
    { name: "Ann and Roy Butler Trail", distance: "10 mi / 16 km", surface: "Crushed Stone", difficulty: "Beginner", description: "Vibrant flat bypass circling Lady Bird Lake directly through central Austin." },
    { name: "Southern Walnut Creek Trail", distance: "7.3 mi / 11.7 km", surface: "Paved Smooth", difficulty: "Beginner", description: "Secluded forest multi-use greenway weaving through quiet East Austin woods." },
    { name: "Veloway Park", distance: "3.1 mi / 5 km", surface: "Dedicated Paved", difficulty: "Beginner", description: "Dedicated paved cycling loop with absolutely no cars allowed. Perfect for interval training." },
    { name: "Barton Creek Greenbelt", distance: "7.8 mi / 12.5 km", surface: "Dirt & Rocks", difficulty: "Advanced", description: "Rugged limestone canyon singletrack, highly recommended for mountain biking." }
  ],
  "new york": [
    { name: "Hudson River Greenway", distance: "12.9 mi / 20.7 km", surface: "Paved Protected", difficulty: "Beginner", description: "America's busiest multi-use path showcasing gorgeous Hudson River and Manhattan skyline views." },
    { name: "Central Park Loop", distance: "6.1 mi / 9.8 km", surface: "Paved / Rolling", difficulty: "Intermediate", description: "Historic park loop winding through rolling glades, reservoirs, and iconic bridges." },
    { name: "Prospect Park Loop", distance: "3.35 mi / 5.4 km", surface: "Paved / Forested", difficulty: "Beginner", description: "Beautiful forested Brooklyn loop offering generous bike lanes and scenic hills." },
    { name: "Shirley Chisholm State Park", distance: "10 mi / 16 km", surface: "Gravel & Dirt", difficulty: "Beginner", description: "Breezy shoreline gravel loops offering sweeping panoramic waterfront viewports." }
  ],
  chicago: [
    { name: "Lakefront Trail", distance: "18.5 mi / 29.8 km", surface: "Paved Protected", difficulty: "Beginner", description: "Stunning paved path stretching along Chicago's spectacular Lake Michigan shoreline." },
    { name: "North Branch Trail", distance: "20 mi / 32 km", surface: "Paved Shared", difficulty: "Beginner", description: "Quiet forest path running along the scenic upper Chicago River corridor." },
    { name: "Des Plaines River Trail", distance: "28 mi / 45 km", surface: "Crushed Stone", difficulty: "Intermediate", description: "Intimate woodland tree canopy, offering scenic unpaved pathways." },
    { name: "Cal-Sag Trail", distance: "26 mi / 42 km", surface: "Paved Multi-use", difficulty: "Beginner", description: "Expansive multi-use bypass running along the scenic Cal-Sag canal waters." }
  ],
  portland: [
    { name: "Willamette River Loop", distance: "11 mi / 17.7 km", surface: "Paved Path", difficulty: "Beginner", description: "Urban bridges and riverside paths offering scenic Portland skyline vistas." },
    { name: "Springwater Corridor", distance: "21 mi / 33.8 km", surface: "Paved Pathway", difficulty: "Beginner", description: "A major multi-use path tracing wetlands, wildlife sanctuaries, and residential boroughs." },
    { name: "Leif Erikson Drive Forest Park", distance: "11.2 mi / 18 km", surface: "Shaded Gravel", difficulty: "Intermediate", description: "Lush deep-woods gravel road tracing the undisturbed coastal mountains of Forest Park." },
    { name: "Marine Drive Trail", distance: "12 mi / 19.3 km", surface: "Paved Shoreline", difficulty: "Beginner", description: "Flat, open shoreline trail running parallel to the majestic Columbia River waters." }
  ],
  denver: [
    { name: "Cherry Creek Trail", distance: "40 mi / 64 km", surface: "Paved", difficulty: "Intermediate", description: "Paved cycling path tracing Cherry Creek all the way from downtown to the reservoir." },
    { name: "South Platte River Trail", distance: "28.5 mi / 46 km", surface: "Paved Pathway", difficulty: "Beginner", description: "Expansive riverway corridor connecting cities and historical landmarks." },
    { name: "Bear Creek Trail", distance: "14.5 mi / 23.3 km", surface: "Paved / Rolling", difficulty: "Intermediate", description: "Climbing approach heading into the scenic Rocky Mountain foothills." },
    { name: "Clear Creek Trail", distance: "20 mi / 32 km", surface: "Paved / Rolling", difficulty: "Intermediate", description: "Canyon corridor linking Denver to the historic gold rush town of Golden." }
  ]
};

const getDynamicPaths = (cityName: string): BikePath[] => {
  return [
    {
      name: `${cityName} Scenic River Trail`,
      distance: "8.4 mi / 13.5 km",
      surface: "Paved & Crushed Gravel",
      difficulty: "Beginner",
      description: `A beautiful riverside multi-use greenway tracing the scenic waterways in the heart of ${cityName}.`
    },
    {
      name: `${cityName} Rail-Trail Corridor`,
      distance: "14.2 mi / 22.8 km",
      surface: "Paved Loop",
      difficulty: "Beginner",
      description: "A converted historic railroad corridor offering flat, traffic-free paths and historic points."
    },
    {
      name: `${cityName} Forest Reserve Loop`,
      distance: "6.5 mi / 10.5 km",
      surface: "Compact Dirt & Shaded Trail",
      difficulty: "Intermediate",
      description: "Wooded parkway offering cool shaded canopies, compact gravel rolling tracks, and stream crossings."
    },
    {
      name: `Downtown ${cityName} Cycling Boulevard`,
      distance: "5.1 mi / 8.2 km",
      surface: "Dedicated Cycle Lanes",
      difficulty: "Intermediate",
      description: `Active cycle tracks linking botanical gardens, historic landmarks, and classic skyline architecture in ${cityName}.`
    }
  ];
};

export const CompanionMap: React.FC<CompanionMapProps> = ({
  weather,
  activeTheme,
  isDarkMode = true,
}) => {
  const { city } = weather;

  // Embedded maps search alignment
  const [mapSearchType, setMapSearchType] = useState<"location" | "repair" | "cafes" | "paths">("paths");
  const [mapPlatform, setMapPlatform] = useState<"google" | "strava">("google");
  const [selectedPath, setSelectedPath] = useState<string | null>(null);

  // Normalize city name to check for curated list
  const normalizedCity = city.toLowerCase().trim();
  let availablePaths: BikePath[] = [];
  if (normalizedCity.includes("seattle")) {
    availablePaths = CURATED_PATHS["seattle"];
  } else if (normalizedCity.includes("san francisco")) {
    availablePaths = CURATED_PATHS["san francisco"];
  } else if (normalizedCity.includes("austin")) {
    availablePaths = CURATED_PATHS["austin"];
  } else if (normalizedCity.includes("new york") || normalizedCity.includes("nyc") || normalizedCity.includes("manhattan") || normalizedCity.includes("brooklyn")) {
    availablePaths = CURATED_PATHS["new york"];
  } else if (normalizedCity.includes("chicago")) {
    availablePaths = CURATED_PATHS["chicago"];
  } else if (normalizedCity.includes("portland")) {
    availablePaths = CURATED_PATHS["portland"];
  } else if (normalizedCity.includes("denver")) {
    availablePaths = CURATED_PATHS["denver"];
  } else {
    availablePaths = getDynamicPaths(city);
  }

  const getMapQueryString = () => {
    if (selectedPath) {
      return `${selectedPath} ${city}`;
    }
    switch (mapSearchType) {
      case "repair":
        return `bicycle repair shops near ${city}`;
      case "cafes":
        return `bike friendly coffee shops cafes bakeries near ${city}`;
      case "paths":
        return `scenic cycling paths routes near ${city}`;
      case "location":
      default:
        return `${city}`;
    }
  };

  const mapEmbedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(getMapQueryString())}&t=&z=13&ie=UTF8&iwloc=&output=embed`;

  return (
    <div className="space-y-5">
      {/* 1. Primary Map Window Card */}
      <div 
        className={`border rounded-3xl p-5 md:p-6 transition-all duration-300 relative overflow-hidden ${
          isDarkMode ? "bg-slate-900/90 border-slate-850" : "bg-white border-slate-200 shadow-md"
        }`}
        id="integrated-companion-map"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800/60 pb-3 mb-5">
          <div className="flex items-center gap-2.5">
            <div className={`p-2 rounded-xl bg-slate-950/40 dark:bg-slate-950/60 border border-slate-250 dark:border-slate-850`}>
              <Map className={`w-4 h-4 ${activeTheme.text}`} />
            </div>
            <div>
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-705 dark:text-slate-100 flex items-center gap-1.5">
                <span>Companion Routes & Maps</span>
                {selectedPath && (
                  <span className={`text-[8px] px-1.5 py-0.5 rounded-full ${activeTheme.badgeBg} ${activeTheme.badgeText} border ${activeTheme.badgeBorder}`}>
                    Trail Active
                  </span>
                )}
              </h3>
              <p className={`text-[9.5px] font-normal ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>Bicycle paths, road repair, & refueling navigator</p>
            </div>
          </div>

          {/* Quick Platform switchers */}
          <div className="flex p-0.5 bg-slate-950/40 dark:bg-slate-955/60 border border-slate-205 dark:border-slate-850 rounded-xl leading-none">
            <button
              onClick={() => setMapPlatform("google")}
              className={`px-3 py-1.5 rounded-lg text-[9px] uppercase font-black transition-colors cursor-pointer ${
                mapPlatform === "google"
                  ? `${activeTheme.bg} text-slate-950 font-black`
                  : isDarkMode ? "text-slate-400 hover:text-slate-200" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Google Maps
            </button>
            <button
              onClick={() => {
                setMapPlatform("strava");
                setSelectedPath(null); // Clear path selection because Strava heatmap is high level
              }}
              className={`px-3 py-1.5 rounded-lg text-[9px] uppercase font-black transition-colors cursor-pointer ${
                mapPlatform === "strava"
                  ? "bg-orange-500 text-slate-950 font-black"
                  : isDarkMode ? "text-slate-400 hover:text-slate-200" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Strava Heatmap
            </button>
          </div>
        </div>

        {/* Action Preset Toggles for Search mapping */}
        {mapPlatform === "google" && (
          <div className="grid grid-cols-4 gap-1.5 mb-4 leading-none">
            {[
              { id: "paths", label: "Trails", icon: Compass },
              { id: "repair", label: "Repairs", icon: Wrench },
              { id: "cafes", label: "Cafes", icon: Coffee },
              { id: "location", label: "General", icon: Navigation }
            ].map((preset) => {
              const active = mapSearchType === preset.id && !selectedPath;
              const Icon = preset.icon;
              return (
                <button
                  key={preset.id}
                  onClick={() => {
                    setSelectedPath(null); // Clear selected path since they shifted preset search type
                    setMapSearchType(preset.id as any);
                  }}
                  className={`py-2 rounded-xl text-[9.5px] uppercase font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer border ${
                    active
                      ? `${activeTheme.bg} text-slate-950 border-transparent font-black shadow-md`
                      : isDarkMode 
                        ? "bg-slate-950/60 border-slate-850 text-slate-400 hover:text-slate-100" 
                        : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-105"
                  }`}
                >
                  <Icon className="w-3 h-3 flex-shrink-0" />
                  <span>{preset.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Interactive Map Core Rendering Container */}
        <div className="mt-2.5 relative space-y-3">
          {mapPlatform === "google" ? (
            <div className="space-y-3">
              <div className="relative">
                <iframe
                  title="Google Companion Map embed"
                  className="w-full h-80 rounded-2xl border border-slate-150 dark:border-slate-850 shadow-inner z-10 block"
                  src={mapEmbedUrl}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                />
                <div className={`absolute bottom-2.5 right-2.5 bg-slate-955/90 backdrop-blur-md px-2.5 py-1.5 rounded-lg border border-slate-800 text-[8.5px] font-bold text-slate-400 shadow-md`}>
                  📍 Coordinates: {weather.lat.toFixed(4)}, {weather.lon.toFixed(4)}
                </div>
              </div>
              
              {/* Direct Maps App Launcher */}
              <div className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                isDarkMode ? "bg-slate-955/40 border-slate-850/80" : "bg-slate-50 border-slate-200"
              }`}>
                <div className="space-y-0.5">
                  <p className="text-[10px] font-black uppercase tracking-wider text-slate-550 dark:text-slate-450">
                    🌍 Ready to Navigate?
                  </p>
                  <p className="text-[11px] font-normal leading-normal text-slate-705 dark:text-slate-350">
                    {selectedPath 
                      ? `Launch interactive route details for "${selectedPath}" directly in Google Maps.` 
                      : `Open the current "${mapSearchType}" search overview query in your Maps App.`}
                  </p>
                </div>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(getMapQueryString())}`}
                  target="_blank"
                  rel="noreferrer"
                  className={`inline-flex items-center justify-center gap-1.5 px-4.5 py-2.5 rounded-xl text-[10.5px] font-black uppercase tracking-wider transition-all hover:scale-[1.02] active:scale-95 shadow-md shrink-0 cursor-pointer ${activeTheme.bg} text-slate-950 font-black`}
                >
                  <span>Open in Maps App</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          ) : (
            /* Strava Heatmap Integration block */
            <div className="p-8 rounded-2xl border border-orange-500/20 bg-orange-500/[0.03] text-center space-y-4">
              <div className="inline-flex p-3 bg-orange-500/10 text-orange-500 rounded-full animate-pulse">
                <Compass className="w-8 h-8" />
              </div>
              <div className="max-w-[420px] mx-auto space-y-2">
                <h4 className="text-sm font-black uppercase text-orange-500">Strava Global Cycling Heatmaps</h4>
                <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                  Sandbox restrictions prevent directly loading the interactive Strava Heatmap in an iframe. Click below to instantly launch the live heatmap focused on {city}!
                </p>
              </div>

              <a
                href={`https://www.strava.com/heatmap#13/${weather.lon.toFixed(5)}/${weather.lat.toFixed(5)}/blue/ride`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-5 py-3 rounded-xl bg-orange-500 hover:bg-orange-600 hover:scale-[1.02] text-slate-950 font-black text-xs uppercase tracking-wider transition-all shadow-lg"
              >
                <span>Launch Live Strava Heatmap</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}
        </div>
      </div>

      {/* 2. Brand New Interactive Possible Bike Paths Nearby */}
      <div 
        className={`border rounded-3xl p-5 md:p-6 transition-all duration-300 relative overflow-hidden ${
          isDarkMode ? "bg-slate-900/90 border-slate-850" : "bg-white border-slate-200 shadow-md"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800/60 pb-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className={`p-2 rounded-xl bg-slate-950/40 dark:bg-slate-950/60 border border-slate-250 dark:border-slate-850`}>
              <Route className={`w-4 h-4 ${activeTheme.text}`} />
            </div>
            <div>
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-705 dark:text-slate-100">
                🚴 Possible Bike Paths Nearby
              </h3>
              <p className={`text-[9.5px] font-normal ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                Select a local path below to instantly plot its terrain, direction, and route coordinates above
              </p>
            </div>
          </div>

          {selectedPath && (
            <button
              onClick={() => {
                setSelectedPath(null);
                setMapSearchType("paths");
              }}
              className="px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider border border-rose-500/20 bg-rose-500/10 text-rose-500 hover:bg-rose-500/15 transition-all cursor-pointer shadow-xs"
            >
              Clear Route Filter
            </button>
          )}
        </div>

        {/* 2x2 Grid of Routes */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {availablePaths.map((path) => {
            const isSelected = selectedPath === path.name;
            const diffColor = 
              path.difficulty === "Beginner" 
                ? "bg-emerald-500/10 border-emerald-500/15 text-emerald-500" 
                : path.difficulty === "Intermediate" 
                  ? "bg-amber-500/10 border-amber-500/15 text-amber-500" 
                  : "bg-rose-500/10 border-rose-500/15 text-rose-500";

            return (
              <div
                key={path.name}
                onClick={(e) => {
                  // If clicking the map link directly, do not select path in app
                  const target = e.target as HTMLElement;
                  if (target.closest("a")) return;
                  
                  setSelectedPath(path.name);
                  setMapPlatform("google"); // Ensure they see it plotted
                }}
                className={`group p-4 rounded-2xl border text-left cursor-pointer transition-all duration-300 relative text-inherit w-full leading-relaxed ${
                  isSelected
                    ? `border-${activeTheme.key}-500/60 ${activeTheme.badgeBg} dark:bg-slate-950/70 shadow-lg scale-[1.01]`
                    : isDarkMode
                      ? "bg-slate-955/35 border-slate-850 hover:bg-slate-950/60 hover:border-slate-750"
                      : "bg-slate-50/40 border-slate-150 hover:bg-slate-100/50 hover:border-slate-350"
                }`}
              >
                {/* Selection accent line indicator */}
                {isSelected && (
                  <div className={`absolute top-0 left-0 bottom-0 w-1 ${activeTheme.bg}`} />
                )}

                <div className="flex items-start justify-between gap-2.5">
                  <div className="space-y-0.5">
                    <h4 className={`text-xs font-black uppercase tracking-tight group-hover:text-emerald-500 dark:group-hover:text-emerald-400 transition-colors ${
                      isSelected ? `${activeTheme.text} font-black` : "text-slate-800 dark:text-slate-100"
                    }`}>
                      {path.name}
                    </h4>
                  </div>
                  <span className={`px-1.5 py-0.5 rounded text-[7.5px] font-black uppercase tracking-widest border leading-none shrink-0 ${diffColor}`}>
                    {path.difficulty}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 mt-2.5 mb-2.5">
                  <span className={`px-2 py-0.5 rounded-lg text-[8px] font-black uppercase flex items-center gap-1 ${
                    isDarkMode ? "bg-slate-950/80 text-slate-400" : "bg-white border border-slate-205 text-slate-600 shadow-xs"
                  }`}>
                    📐 {path.distance}
                  </span>
                  <span className={`px-2 py-0.5 rounded-lg text-[8px] font-black uppercase flex items-center gap-1 ${
                    isDarkMode ? "bg-slate-955/80 text-slate-405" : "bg-white border border-slate-205 text-slate-600 shadow-xs"
                  }`}>
                    🚴 {path.surface}
                  </span>
                </div>

                <p className={`text-[10px] leading-relaxed ${
                  isDarkMode ? "text-slate-400" : "text-slate-550"
                }`}>
                  {path.description}
                </p>

                <div className="flex items-center justify-between mt-3 text-[9px] font-bold uppercase tracking-wider text-slate-450 transition-colors pt-1 border-t border-slate-100/50 dark:border-slate-800/20">
                  <div className="flex items-center gap-0.5 group-hover:text-emerald-500 dark:group-hover:text-emerald-400">
                    <span>Plat Route Coordinates</span>
                    <ChevronRight className="w-2.5 h-2.5 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(path.name + " " + city)}`}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => {
                      e.stopPropagation(); // Avoid selecting path on outer element click
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[8px] font-black border transition-all ${
                      isSelected
                        ? "bg-slate-950/50 border-slate-800 text-slate-300 hover:text-white hover:bg-slate-950"
                        : "bg-emerald-500/10 border-emerald-500/20 text-emerald-500 hover:bg-emerald-500 hover:text-slate-905 hover:border-transparent font-black"
                    }`}
                  >
                    <span>Maps App</span>
                    <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
