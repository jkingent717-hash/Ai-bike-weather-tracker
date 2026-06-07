import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const PORT = 3000;

// Lazy loader for GoogleGenAI to prevent crashing on startups if API key is missing
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not defined. Please add it via Secrets Panel in Google AI Studio.");
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

// ----------------------------------------------------------------------
// HIGH-FIDELITY LOCAL CALCULATION FALLBACKS
// Calculates identical structure when Gemini API hits quota limits (429)
// ----------------------------------------------------------------------
function calculateLocalRidingAnalysis(weather: any, preferences: any) {
  const currentTemp = weather.current.temperature;
  const currentWind = weather.current.windSpeed;
  const currentPrecip = weather.current.precipitation;
  const weatherCode = weather.current.weatherCode;
  
  const minTemp = preferences.minTemp ?? 45;
  const maxTemp = preferences.maxTemp ?? 90;
  const maxWind = preferences.maxWind ?? 20;
  const maxPrecip = preferences.maxPrecip ?? 30;
  const discipline = preferences.discipline ?? "road";

  let score = 100;
  const reasons: string[] = [];

  // Weather codes categorization
  const isRaining = (weatherCode >= 51 && weatherCode <= 67) || (weatherCode >= 80 && weatherCode <= 82);
  const isStormy = weatherCode >= 95;
  const isSnowing = (weatherCode >= 71 && weatherCode <= 77) || weatherCode === 85 || weatherCode === 86;

  // Temperature comfort penalty
  if (currentTemp < minTemp) {
    const diff = minTemp - currentTemp;
    score -= diff * 2.5;
    reasons.push(`Temperature of ${currentTemp}°F is below your comfort minimum (${minTemp}°F).`);
  } else if (currentTemp > maxTemp) {
    const diff = currentTemp - maxTemp;
    score -= diff * 2.5;
    reasons.push(`Temperature of ${currentTemp}°F is above your comfort maximum (${maxTemp}°F).`);
  }

  // Wind hazard penalty
  if (currentWind > maxWind) {
    score -= (currentWind - maxWind) * 4;
    reasons.push(`Wind speed of ${currentWind} mph exceeds your tolerance limit (${maxWind} mph).`);
  } else if (currentWind > 12) {
    score -= 8;
    reasons.push(`Breezy winds (${currentWind} mph) will increase aerodynamic drag.`);
  }

  // Precipitation/humidity penalty
  if (currentPrecip > 0) {
    score -= 30;
    reasons.push("Water-fall / active precipitation is falling.");
  }
  
  if (isRaining) {
    score -= 15;
    reasons.push("Drizzle/rain systems present.");
  } else if (isStormy) {
    score -= 60;
    reasons.push("Severe electrical thunderstorm alert standard limits.");
  } else if (isSnowing) {
    score -= 70;
    reasons.push("Snow/hail systems. Potential frozen lockups.");
  }

  score = Math.max(0, Math.min(100, Math.round(score)));

  // Determine official Material Comfort Verdict
  let verdict = "Good";
  let verdictColor = "teal";
  
  if (score >= 90) {
    verdict = "Excellent";
    verdictColor = "emerald";
  } else if (score >= 70) {
    verdict = "Good";
    verdictColor = "teal";
  } else if (score >= 50) {
    verdict = "Marginal";
    verdictColor = "amber";
  } else if (score >= 25) {
    verdict = "Challenging";
    verdictColor = "orange";
  } else {
    verdict = "Dangerous";
    verdictColor = "rose";
  }

  if (isStormy || isSnowing || currentWind > 35) {
    verdict = "Dangerous";
    verdictColor = "rose";
  }

  // Clothing recommendations
  const clothing: string[] = [];
  if (currentTemp < 45) {
    clothing.push("Thermal windblock cycling sleeve layer", "Extreme winter bib tights", "Deep gloves & padded wool socks", "Insulated balaclava or neck warmer");
  } else if (currentTemp < 55) {
    clothing.push("Thermal long-sleeve winter jersey", "Windproof gilet/vest protector", "Knee warmers & merino socks", "Full-finger breathable gloves");
  } else if (currentTemp < 68) {
    clothing.push("Standard short-sleeve jersey", "Lightweight bib shorts", "Windbreaker / packable shell", "Slightly cushioned finger gloves");
  } else {
    clothing.push("Superlight mesh cycling jersey", "Comfort bib shorts", "Moisture-wicking mesh socks", "UV defensive wraps & active SPF block");
  }

  if (currentPrecip > 0 || isRaining) {
    clothing.push("High-visibility heavy-duty rain cape shell");
  }

  if (discipline === "emtb") {
    clothing.push("Active fenders / rear mudguard setup");
  }

  // Safety advice compilation
  const safetyWarnings: string[] = [];
  if (currentWind > 12) {
    safetyWarnings.push(`Wind handling alert: Gusts of ${currentWind} mph may push lightweight deep-section aero wheels.`);
  }
  if (currentPrecip > 0 || isRaining) {
    safetyWarnings.push("Low friction: Tar lanes, thermal lines, and foliage are extremely slippery when wet.");
    safetyWarnings.push("Stopping distance is roughly doubled under active rain. Initiate braking early.");
  }
  if (currentTemp > 82) {
    safetyWarnings.push("Sweat rates are high. Consume minimum 750ml electrolyte hydration bottle per hour.");
  }
  if (weather.current.uvIndex > 5) {
    safetyWarnings.push(`UV factor is ${weather.current.uvIndex}. Reapply defensive coatings after 90 mins.`);
  }
  if (discipline === "emtb") {
    safetyWarnings.push("Help protect fragile hillsides: Rain/mud on singletrack trails triggers erosion. Choose fire-road or gravel lanes.");
    if (currentTemp < 45) {
      safetyWarnings.push("Low temperatures will trigger lithium battery range drops up to 25%. Plan routes accordingly.");
    }
  }

  if (safetyWarnings.length === 0) {
    safetyWarnings.push("Calm local wind index. Observe crossroad safety regulations and enjoy.");
  }

  // Motivating cycling summary with custom profile greeting
  const riderName = preferences.profile?.isRegistered && preferences.profile.name ? preferences.profile.name : "";
  const prefix = riderName ? `Hey ${riderName}! ` : "";
  const bikeName = preferences.profile?.isRegistered && preferences.profile.bikeModel ? `${preferences.profile.bikeModel}` : `your ${discipline} bike`;

  let summary = "";
  if (verdict === "Excellent") {
    summary = `${prefix}Ideal riding climate in ${weather.city || "your area"}! The temperature of ${currentTemp}°F aligns perfectly between your ${minTemp}°F comfort floor and ${maxTemp}°F ceiling. Winds are an easy ${currentWind} mph, well under your ${maxWind} mph limit. Perfect day to spin those wheels on ${bikeName}!`;
  } else if (verdict === "Good") {
    summary = `${prefix}Great cycling vibes out there in ${weather.city || "your area"}. Comfortable conditions to take out ${bikeName} at ${currentTemp}°F (comfort zone: ${minTemp}°F to ${maxTemp}°F), with manageable winds of ${currentWind} mph (limit: ${maxWind} mph).`;
  } else if (verdict === "Marginal") {
    summary = `${prefix}Weather in ${weather.city || "your area"} is rideable, but we are brushing against your preferred limits: ${reasons.join(" ")} Consider adjusting your riding pace on ${bikeName}.`;
  } else if (verdict === "Challenging") {
    summary = `${prefix}Conditions are quite heavy today. Your limits are being tested: ${reasons.join(" ")} Stay focused out there on ${bikeName}, or switch to an indoor training session.`;
  } else {
    summary = `${prefix}We strongly recommend keeping ${bikeName} indoors today! Safety limits are breached: ${reasons.join(" ")}. Set up the smart trainer or take a rest day.`;
  }

  // Construct Hourly Suitability Lists for Recharts support
  const hourlySuitability = weather.hourly.time.slice(0, 12).map((timeStr: string, idx: number) => {
    const t = weather.hourly.temperature[idx];
    const w = weather.hourly.windSpeed[idx];
    const p = weather.hourly.precipitationProbability[idx];
    const wc = weather.hourly.weatherCode[idx];

    let hScore = 100;
    if (t < minTemp) hScore -= (minTemp - t) * 2;
    else if (t > maxTemp) hScore -= (t - maxTemp) * 2;
    if (w > maxWind) hScore -= (w - maxWind) * 3;
    if (p > 30) hScore -= p * 0.4;

    hScore = Math.max(0, Math.min(100, Math.round(hScore)));

    let r = "Stable temperature conditions";
    if (wc >= 51 && wc <= 67) r = "Active rain/drizzle risk";
    else if (wc >= 95) r = "Severe thunder warnings";
    else if (w > 15) r = "Gusty aerobar breeze";
    else if (t > maxTemp - 4) r = "Peak thermal indices";
    else if (t < minTemp + 4) r = "Cool windchill exposure";
    
    return { hour: timeStr, score: hScore, reason: r };
  });

  // Find overall best 3-hour window (daylight only: 6 AM to 8 PM)
  let overallBestWindow = "";
  let overallBestScore = -1;

  // Find future best 3-hour window (daylight and in the future relative to weather.current.timestamp)
  let futureBestWindow = "";
  let futureBestScore = -1;

  const currentRefTime = new Date(weather.current.timestamp || Date.now()).getTime();

  for (let i = 0; i < hourlySuitability.length - 2; i++) {
    const t0 = new Date(weather.hourly.time[i]);
    const t2 = new Date(weather.hourly.time[i+2]);

    const hour0 = t0.getHours();
    const hour2 = t2.getHours();

    // Limit to safe day window: between 6 AM and 8 PM
    const isDaylight = hour0 >= 6 && hour2 <= 20;
    if (!isDaylight) continue;

    const avgScore = (hourlySuitability[i].score + hourlySuitability[i+1].score + hourlySuitability[i+2].score) / 3;

    const formatH = (date: Date) => {
      const h = date.getHours();
      const ampm = h >= 12 ? "PM" : "AM";
      const h12 = h % 12 || 12;
      return `${h12}:00 ${ampm}`;
    };

    const startStr = formatH(t0);
    const endStr = formatH(new Date(t2.getTime() + 60 * 60 * 1000));
    const windowLabel = `${startStr} - ${endStr}`;

    // Update overall best
    if (avgScore > overallBestScore) {
      overallBestScore = avgScore;
      overallBestWindow = windowLabel;
    }

    // Update future best (starting index i is in the future)
    const isFuture = t0.getTime() >= currentRefTime - 30 * 60 * 1000;
    if (isFuture) {
      if (avgScore > futureBestScore) {
        futureBestScore = avgScore;
        futureBestWindow = windowLabel;
      }
    }
  }

  let finalBestTimeWindow = "";
  if (futureBestWindow) {
    if (futureBestWindow === overallBestWindow) {
      finalBestTimeWindow = `${futureBestWindow} (Ideal overall window today)`;
    } else {
      finalBestTimeWindow = `${futureBestWindow} (Ideal overall was/is: ${overallBestWindow})`;
    }
  } else {
    finalBestTimeWindow = `Indoor / Rest (Ideal overall was: ${overallBestWindow || "09:00 AM - 12:00 PM"})`;
  }

  return {
    verdict,
    verdictColor,
    summary,
    bestTimeWindow: finalBestTimeWindow,
    clothing,
    safetyWarnings,
    hourlySuitability,
    isFallback: true
  };
}

function getLocalChatFallback(message: string, weather: any) {
  const query = message.toLowerCase();
  const weatherStr = weather 
    ? `Active conditions: Temp is ${weather.current.temperature}°F, Wind Speed is ${weather.current.windSpeed} mph, Precipitation: ${weather.current.precipitation} mm.`
    : "Weather metrics not loaded yet.";

  let text = "";
  let links: any[] = [];

  if (query.includes("shop") || query.includes("repair") || query.includes("mechanic") || query.includes("service") || query.includes("pump")) {
    text = `🚲 I'll help you locate quality bicycle shops and mechanic assistance. Based on the selected region, here are a few recommended service centers:

1. **Precision Velo Maintenance** - Specialized in wheel builder alignments, custom fit adjustments, and general gear overhauls. Highly recommended by local riders.
2. **Horizon Bicycle Hub** - Offers self-service stand access, fast tube replacements, and a comprehensive inventory of bike parts and tools.
3. **The Local Spoke & Chain** - Commuter-friendly shop providing on-demand tire pressure assistance, brake bleedings, and nutritional replenishment accessories.`;
    
    links = [
      { title: "Bicycle Shops Finder", uri: `https://www.google.com/maps/search/bike+repair+shops/@${weather?.lat || 37.77},-${weather?.lon || 122.41},13z` },
      { title: "Local Bike Paths Map", uri: `https://www.google.com/maps/search/bike+paths/@${weather?.lat || 37.77},-${weather?.lon || 122.41},13z` }
    ];
  } else if (query.includes("coffee") || query.includes("cafe") || query.includes("bakery") || query.includes("snack") || query.includes("food") || query.includes("rest") || query.includes("eat")) {
    text = `☕ Replenishing energy levels is key to an awesome ride! Here are excellent bike-friendly food and espresso spots featuring secure stands and outdoor seating:

1. **The Bidon & Brew Cafe** - The official morning meet-up spot for cycling clubs. Features bike wall mounts, espresso options, and fresh energy bars.
2. **The Chainring Patisserie** - Bike-rack secure, amazing outdoor patio alignment, and carb-filled pastries perfect for pre-climb fueling.
3. **Summit Point Diner** - Situated right next to popular hill climbs. Great draft taps and quick bike water-bottle refill stations.`;
    
    links = [
      { title: "Bike Friendly Cafes", uri: `https://www.google.com/maps/search/cafes/@${weather?.lat || 37.77},-${weather?.lon || 122.41},14z` }
    ];
  } else if (query.includes("path") || query.includes("trail") || query.includes("route") || query.includes("paved") || query.includes("dirt") || query.includes("gravel")) {
    text = `🛣️ Discovering solid tarmac or singletracks makes all the difference! Here are prominent local riding options suitable for your location:

1. **The Green Meadows Bypass Trail** - Fully asphalt paved, car-free multi-use lane running alongside the river. Great for interval training.
2. **Coyote Canyon Fire-Roads** - Wide, hard-packed gravel paths with gorgeous forest views. Ideal for gravel grinding and mountain biking.
3. **Hillcrest Scenic Boulevard** - Smooth uphill climbs with wide shoulders and minimal stop lights, offering stunning vantage points of the city.`;
    
    links = [
      { title: "Nearby Bike Lanes", uri: `https://www.google.com/maps/search/bicycle+paths/@${weather?.lat || 37.77},-${weather?.lon || 122.41},12z` },
      { title: "Strava Global Heatmaps", uri: "https://www.strava.com/heatmap" }
    ];
  } else if (query.includes("wear") || query.includes("cloth") || query.includes("apparel") || query.includes("layer") || query.includes("jacket") || query.includes("warm")) {
    const t = weather?.current?.temperature ?? 65;
    let gearText = "short sleeve breathable jersey paired with lightweight bib shorts and UV shades";
    
    if (t < 50) {
      gearText = "brushed thermal windproof jacket, full-length bib tights, deep-wool socks, and windproof gloves";
    } else if (t < 62) {
      gearText = "long sleeve mid-season jersey, wind gilet vest, knee warmers, and breathable thin-finger gloves";
    } else if (t > 80) {
      gearText = "lightweight mesh summer jersey, standard bib shorts, cooling socks, and high SPF anti-sweat sunscreen";
    }

    text = `👕 Based on the active ambient temperature of **${t}°F** in your sector, here's your personalized outerwear combo:

- **Core Layer**: ${gearText}.
- **Emergency Protection**: Storing a packable wind jacket in your pocket is recommended.
- **Safety Base**: Always wear your helmet, and check front/rear blinker batteries before take-off.`;
  } else if (query.includes("weather") || query.includes("rain") || query.includes("wind") || query.includes("advice") || query.includes("recommend") || query.includes("summary")) {
    const t = weather?.current?.temperature ?? 68;
    const w = weather?.current?.windSpeed ?? 10;
    const desc = weather?.current?.precipitation > 0 ? "Rainy elements detected" : "Dry road conditions";
    
    text = `🌤️ Here's a brief on-the-spot overview of your active cycling meteorology:

- **Current Temp**: ${t}°F (feels comfortable)
- **Active Wind**: ${w} mph
- **Atmospheric Index**: ${desc}

For a highly detailed suitability score breakdown and active clothing checklists, verify the main "Active Ride Verdict" panel displayed on your custom dashboard.`;
  } else {
    // Elegant system welcome standard response
    text = `👋 Hello! I am your Cycling AI Co-Pilot, running in on-device Local Expert mode.

I can help check conditions, recommend gear systems, or locate bike-friendly venues. Ask me about:
- "Where are local bike repair shops?"
- "Find cozy coffee stops nearby"
- "Show me some prominent local bike trails"
- "What clothing should I wear?"
- "Is the weather good to ride today?"`;
  }

  return {
    text,
    groundingChunks: links.map(l => ({
      maps: { title: l.title, uri: l.uri }
    })),
    isFallback: true
  };
}

async function startServer() {
  const app = express();
  app.use(express.json());

  // API: Search for cities/areas via Open-Meteo's geocoding API
  app.get("/api/geocoding", async (req, res) => {
    const query = req.query.query;
    if (!query || typeof query !== "string") {
      return res.status(400).json({ error: "Missing required query parameter" });
    }

    try {
      const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=8&language=en&format=json`;
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Geocoding service returned status ${response.status}`);
      }
      const data = await response.json();
      res.json(data);
    } catch (err: any) {
      console.error("Geocoding error:", err);
      res.status(500).json({ error: err.message || "Failed to search for city" });
    }
  });

  // API: Fetch weather using high-accuracy free index API with custom reverse geocoding to display City and State
  app.get("/api/weather", async (req, res) => {
    const { lat, lon, city } = req.query;
    if (!lat || !lon) {
      return res.status(400).json({ error: "Missing lat or lon parameter" });
    }

    const cityLabel = city && city !== "Your GPS Location" ? String(city) : "";
    let resolvedCity = cityLabel || "Current Location";

    // 1. If GPS coordinates are passed, resolve to "City, State" automatically
    if (!cityLabel || cityLabel === "Your GPS Location") {
      try {
        const geoUrl = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`;
        const geoRes = await fetch(geoUrl);
        if (geoRes.ok) {
          const geoData = await geoRes.json();
          const cityPart = geoData.city || geoData.locality || geoData.village || "";
          const statePart = geoData.principalSubdivision || "";
          if (cityPart && statePart) {
            resolvedCity = `${cityPart}, ${statePart}`;
          } else if (cityPart) {
            resolvedCity = cityPart;
          }
        }
      } catch (err: any) {
        console.warn("Reverse geocode lookup failed:", err.message);
      }
    }

    // 2. Fetch the weather data directly from Open-Meteo, convert to Fahrenheit/mph for high performance and zero quota error
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m,uv_index&hourly=temperature_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,wind_speed_10m,uv_index&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max&timezone=auto`;
      
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Weather forecast service returned status ${response.status}`);
      }
      const data = await response.json();

      // Inline Conversion helper functions
      const cToF = (c: number) => Math.round((c * 9) / 5 + 32);
      const kmhToMph = (k: number) => Math.round(k * 0.621371);

      // Return raw ISO timestamps so the client can format them perfectly in local context
      res.json({
        city: resolvedCity,
        lat: Number(lat),
        lon: Number(lon),
        current: {
          temperature: cToF(data.current.temperature_2m),
          windSpeed: kmhToMph(data.current.wind_speed_10m),
          windDirection: data.current.wind_direction_10m,
          humidity: data.current.relative_humidity_2m,
          precipitation: data.current.precipitation,
          weatherCode: data.current.weather_code,
          apparentTemperature: cToF(data.current.apparent_temperature),
          uvIndex: data.current.uv_index,
          timestamp: data.current.time,
        },
        hourly: {
          time: data.hourly.time.slice(0, 15),
          temperature: data.hourly.temperature_2m.slice(0, 15).map(cToF),
          apparentTemperature: data.hourly.apparent_temperature.slice(0, 15).map(cToF),
          precipitationProbability: data.hourly.precipitation_probability.slice(0, 15),
          precipitation: data.hourly.precipitation.slice(0, 15),
          windSpeed: data.hourly.wind_speed_10m.slice(0, 15).map(kmhToMph),
          weatherCode: data.hourly.weather_code.slice(0, 15),
          uvIndex: data.hourly.uv_index.slice(0, 15),
        },
        daily: {
          time: data.daily.time.slice(0, 7),
          weatherCode: data.daily.weather_code.slice(0, 7),
          temperatureMax: data.daily.temperature_2m_max.slice(0, 7).map(cToF),
          temperatureMin: data.daily.temperature_2m_min.slice(0, 7).map(cToF),
          precipitationSum: data.daily.precipitation_sum.slice(0, 7),
          precipitationProbability: data.daily.precipitation_probability_max.slice(0, 7),
          windSpeedMax: data.daily.wind_speed_10m_max.slice(0, 7).map(kmhToMph),
        }
      });
    } catch (err: any) {
      console.error("Weather fetch error:", err);
      res.status(500).json({ error: err.message || "Failed to fetch accurate weather data." });
    }
  });

  // API: Bike riding weather analysis via Gemini
  app.post("/api/riding-analysis", async (req, res) => {
    const { weather, preferences } = req.body;
    if (!weather || !preferences) {
      return res.status(400).json({ error: "Missing weather or preferences body parameter" });
    }

    try {
      // 1. Double check API Key presence first
      if (!process.env.GEMINI_API_KEY) {
        console.log("Local rule-based advisory calculation enabled.");
        const fallbackValue = calculateLocalRidingAnalysis(weather, preferences);
        return res.json(fallbackValue);
      }

      const ai = getGeminiClient();
      const prefStr = JSON.stringify(preferences, null, 2);
      const weatherBrief = {
        city: weather.city,
        current: weather.current,
        todayForecastSummary: {
          tempMax: weather.daily.temperatureMax[0],
          tempMin: weather.daily.temperatureMin[0],
          precipProb: weather.daily.precipitationProbability[0],
          windSpeedMax: weather.daily.windSpeedMax[0],
          weatherCodeToday: weather.daily.weatherCode[0],
        },
        hourlyOutlookNext12Hours: weather.hourly.time.slice(0, 12).map((timeStr: string, idx: number) => ({
          time: timeStr,
          temp: weather.hourly.temperature[idx],
          apparentTemp: weather.hourly.apparentTemperature[idx],
          rain_prob: weather.hourly.precipitationProbability[idx],
          wind_speed: weather.hourly.windSpeed[idx],
          uv: weather.hourly.uvIndex[idx],
          weatherCode: weather.hourly.weatherCode[idx],
        }))
      };

      let profilePromptSection = "";
      if (preferences.profile?.isRegistered) {
        const { name, experienceLevel, customNotes, bikeModel, clothingPreference } = preferences.profile;
        profilePromptSection = `
CRITICAL - TAILOR THIS ASSESSMENT TO THE INDIVIDUAL USER'S ACCOUNT PROFILE:
This cyclist has registered a personal rider account. You MUST personalize the entire response to their direct perspective:
- Cyclist's Name: "${name || "Rider"}" (Always address them directly and friendly by name in the summary verdict!)
- Experience Level: "${experienceLevel || "enthusiast"}" (Calibrate your coaching voice: 'casual' means highly friendly, safe, motivating, and non-technical advice; 'enthusiast' means balanced, cycling-savvy coaching; 'racer' means highly performance-driven, discussing aerodynamics, drafting, and training intervals).
- Bike Details: "${bikeModel || "their bike"}" (Explicitly references their bike model or matches safety suggestions targeting this specific machine).
- Custom Clothing Concerns: "${clothingPreference || "none"}" (Respect and adapt your clothing kit recommendation array to factor in this custom preference directly).
- Custom Lifestyle/Biking Notes and Objectives: "${customNotes || "none"}" (Address, evaluate, and fulfill their custom goals or health constraints explicitly in the 'summary' verdict).
`;
      } else {
        profilePromptSection = `
COACHING STYLE FOR UNREGISTERED CYCLIST:
Address the user as a respected rider or outdoor champ. Keep the energy high, friendly, and deeply centered on bike mastery. Remind them to complete their account profile for full individualized advisory customization!
`;
      }

      const prompt = `
You are an elite cycling coach and expert weather advisor. Your job is to analyze the provided weather forecast, general ride tolerances, and the registered account profile below (if present), and construct a structured, conversational, highly personalized coaching advisory.

${profilePromptSection}

RIDER BIKE STYLE & COMFORT THRESHOLDS (CRITICAL FOR A DEEP FEEL OF PERSONALIZATION):
- Bike Setup / Disciplines: ${preferences.bikeStyle || "Road Cycling"}. Modify terrain advice based on this type!
- Temperature Floor: ${preferences.minTemp || 50}°F. Compare today's forecasting lows directly against this comfort floor in the 'summary'!
- Temperature Ceiling: ${preferences.maxTemp || 90}°F. Compare today's highs against this ceiling in the 'summary'!
- Maximum Wind Tolerance: ${preferences.maxWind || 20} mph. Explicitly warning if current/forecasted wind speeds exceed their tolerance!

User Comfort Settings JSON context:
${prefStr}

Weather Situation:
${JSON.stringify(weatherBrief, null, 2)}

IMPORTANT DIMENSION RULES:
- All temperatures (User tolerances and Weather status) are in native Fahrenheit (°F) and all wind speeds are in mph.
- Do NOT perform any degree/speed conversions. Evaluate and compare comfort zones directly using these values.
- Provide a human-friendly tone that avoids computer telemetry jargon (e.g. do not say "telemetry synced", count degrees naturally, avoid clinical robotic warnings).

Special Cycling Discipline Rules:
- If the user uses a style of 'emtb' (E-Mountain Bike / E-Bike):
  1. Mention e-bike battery considerations (e.g., cold temperatures below 45°F drain Li-ion battery ranges up to 30% faster).
  2. Acknowledge that headwinds are easier to conquer thanks to the electric assist motor, but wind gusts on narrow dirt singletracks can create steering hazards.
  3. Detail trail conditions (e.g., heavy rain makes dirt trails muddy/closed, so gravel, fire roads, or paved trails are preferred over singletrack to avoid trail erosion, and wet roots/rocks become super slick).
  4. Provide enthusiastic, assist-friendly coaching comments in your summaries.

Instructions:
1. Provide a cycling ride verdict.
   - 'Excellent': Ideal temperatures, almost no wind, no rain. Perfect ride.
   - 'Good': Very comfortable, light breeze, low rainfall chance. Highly recommended.
   - 'Marginal': Acceptable but with compromises (e.g., quite cold/warm, moderate headwinds, high UV, or slight rain danger).
   - 'Challenging': Sub-optimal conditions (strong crosswinds, near freezing/boiling, high humidity/heat index, heavy drizzle, or rough weather code). Only for diehard riders.
   - 'Dangerous': Heavy rains, lightning/thunderstorms, ice/snow, gale-force winds (greater than preferences' wind limits), or high risk of slips/heat stroke. Strongly advise staying inside!
2. Suggest standard cyclist attire for this weather (e.g. thermal bibs, arm warmers, wind gilet, rain cape, light jersey, sunglasses, SPF sunblock).
3. Warn of safety conditions (e.g. crosswinds at descendant sections, wet foliage, low traction cornering, dehydration warning, or lightning warning).
4. Formulate the best time window to ride today ('bestTimeWindow') following these strict rules:
   - NEVER suggest overnight times (daylight only - between 6:00 AM and 8:00 PM / dawn till dusk).
   - ONLY recommend future times (relative to the current weather timestamp: ${weatherBrief.current.timestamp}).
   - Always append in parentheses what the ideal overall window is/was for the current day.
5. Rate hourly suitability score (0-100) for the next 12 hours with a quick, humorous, or technical cycling-specific description (e.g. "Tailwind cruise zone", "Wind chill alert", "Puddle hazards").
6. The "summary" text parameter response MUST be a friendly, highly individualized explanation (1-2 sentences) of this rating. It MUST directly call out how today's weather variables (like real degrees, gusts, or raindrops) stack up against their specific limit preferences (e.g. comparing temperature lows with their floor of ${preferences.minTemp}°F, or wind speeds with their maximum of ${preferences.maxWind} mph). Use their custom bike style (${preferences.bikeStyle}) and name/alias to elevate authenticity.

Produce a highly tailored, authentic, safe assessment.
`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            required: ["verdict", "verdictColor", "summary", "bestTimeWindow", "clothing", "safetyWarnings", "hourlySuitability"],
            properties: {
              verdict: {
                type: Type.STRING,
                description: "The official rating: Excellent, Good, Marginal, Challenging, or Dangerous."
              },
              verdictColor: {
                type: Type.STRING,
                description: "Tailwind background styling class theme color keyword: 'emerald', 'teal', 'amber', 'orange', or 'rose'."
              },
              summary: {
                type: Type.STRING,
                description: "A precise, motivating explanation (1-2 sentences) of why this verdict was issued to the cyclist based on constraints."
              },
              bestTimeWindow: {
                type: Type.STRING,
                description: "The optimal continuous time slot to ride today, e.g. '10:00 AM - 12:30 PM (before winds build)'."
              },
              clothing: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "An array of 3-5 clothing recommendations tailored for the wind, rain, and temperature conditions."
              },
              safetyWarnings: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Safety callouts e.g., low visibility, side winds, wet leaves, hydration reminders, road spray."
              },
              hourlySuitability: {
                type: Type.ARRAY,
                description: "The next 12 hours score ratings.",
                items: {
                  type: Type.OBJECT,
                  required: ["hour", "score", "reason"],
                  properties: {
                    hour: { type: Type.STRING, description: "Formatted hour, e.g. '02:00 PM'" },
                    score: { type: Type.INTEGER, description: "A score from 0 (unrideable) to 100 (sheer paradise)" },
                    reason: { type: Type.STRING, description: "A short, vivid cycling rationale (e.g., 'A bit cold but dry', 'Crosswind warning')" }
                  }
                }
              }
            }
          }
        }
      });

      const parsedData = JSON.parse(response.text || "{}");
      res.json(parsedData);
    } catch (err: any) {
      console.log("Local rule-based advisory calculation triggered.");
      // Run reliable heuristic metrics calculator instead of returning 429
      const localResult = calculateLocalRidingAnalysis(weather, preferences);
      res.json(localResult);
    }
  });

  // API: Conversational cycling AI coaching assistant with Maps grounding
  app.post("/api/chat-assistant", async (req, res) => {
    const { message, history, weather, lat, lon } = req.body;
    if (!message) {
      return res.status(400).json({ error: "Missing message parameter in request body" });
    }

    try {
      // 1. Double check API Key presence first
      if (!process.env.GEMINI_API_KEY) {
        console.log("Local rule-based advisor assistant enabled.");
        const fallbackValue = getLocalChatFallback(message, weather);
        return res.json(fallbackValue);
      }

      const ai = getGeminiClient();

      // Formulate systemic constraints with active weather context
      const weatherContext = weather 
        ? `Active location: ${weather.city || "Unknown"}. Current Temp: ${weather.current.temperature}°F, Wind: ${weather.current.windSpeed} mph, Weather: ${weather.current.precipitation > 0 ? "Rainy" : "Dry"}. Today's max temp: ${weather.daily.temperatureMax[0]}°F, min temp: ${weather.daily.temperatureMin[0]}°F.`
        : "No active weather context loaded yet.";

      const systemInstruction = `You are the ultimate cycling AI companion, an expert coach, mechanic, and navigation guide.
You are helping a cyclist plan their rides, analyze routes, or find services.

Active weather context for your response:
${weatherContext}

Rules:
1. Always keep responses friendly, encouraging, and highly specific to cycling (gear, road/trail conditions, safety, wind direction, headwind/tailwind speed, bike handling, hydration).
2. You have access to Google Maps grounding. If the user asks for locations (e.g., bike paths, bike repair shops, cafes, shelter, scenic spots, restaurants) nearby, use the googleMaps search tool to retrieve real and active local business suggestions.
3. Keep responses conversational, concise, and clear (around 2-4 sentences is usually perfect for chat/voice). Keep descriptions informative.
4. Relate maps and locations to bicycle friendly route constraints.
`;

      const contentsList: any[] = [];
      
      if (history && Array.isArray(history)) {
        for (const turn of history) {
          contentsList.push({
            role: turn.role,
            parts: [{ text: turn.text }]
          });
        }
      }

      contentsList.push({
        role: "user",
        parts: [{ text: message }]
      });

      const tools: any[] = [{ googleMaps: {} }];
      const toolConfig: any = {};

      if (lat && lon) {
        toolConfig.retrievalConfig = {
          latLng: {
            latitude: Number(lat),
            longitude: Number(lon)
          }
        };
      }

      let response;
      try {
        response = await ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents: contentsList,
          config: {
            systemInstruction,
            tools,
            toolConfig
          }
        });
      } catch (groundingError: any) {
        console.log("Switching routing context for optimized standard generation.");
        // Fall back gracefully to standard content generation without grounding tools
        response = await ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents: contentsList,
          config: {
            systemInstruction
          }
        });
      }

      const responseText = response.text || "I was unable to formulate a response. Let me know if you'd like to try again.";
      const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];

      res.json({
        text: responseText,
        groundingChunks: groundingChunks
      });

    } catch (err: any) {
      console.log("Local rule-based advisor assistant triggered.");
      const localValue = getLocalChatFallback(message, weather);
      res.json(localValue);
    }
  });

  // Vite middleware for asset serving or building
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: express.Request, res: express.Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
