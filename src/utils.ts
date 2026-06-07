import { BikeStyle, RiderPreferences } from "./types";

export const DEFAULT_PREFERENCES: Record<BikeStyle, RiderPreferences> = {
  road: {
    bikeStyle: 'road',
    minTemp: 50, // 50°F
    maxTemp: 90, // 90°F
    maxWind: 15, // 15 mph
    maxRainChance: 20, // %
    useImperial: true,
  },
  gravel: {
    bikeStyle: 'gravel',
    minTemp: 41, // 41°F
    maxTemp: 95, // 95°F
    maxWind: 18, // 18 mph
    maxRainChance: 40, // %
    useImperial: true,
  },
  commute: {
    bikeStyle: 'commute',
    minTemp: 35, // 35°F
    maxTemp: 100, // 100°F
    maxWind: 22, // 22 mph
    maxRainChance: 60, // %
    useImperial: true,
  },
  casual: {
    bikeStyle: 'casual',
    minTemp: 59, // 59°F
    maxTemp: 86, // 86°F
    maxWind: 11, // 11 mph
    maxRainChance: 10, // %
    useImperial: true,
  },
  emtb: {
    bikeStyle: 'emtb',
    minTemp: 39, // 39°F
    maxTemp: 91, // 91°F
    maxWind: 20, // 20 mph
    maxRainChance: 50, // %
    useImperial: true,
  },
};

// Conversions (for compatibility/identity)
export function cToF(celsius: number): number {
  return celsius;
}

export function fToC(fahrenheit: number): number {
  return fahrenheit;
}

export function kmhToMph(kmh: number): number {
  return kmh;
}

export function mphToKmh(mph: number): number {
  return mph;
}

export function formatTemp(tempF: number, _useImperial?: boolean): string {
  return `${Math.round(tempF)}°F`;
}

export function formatWind(windMph: number, _useImperial?: boolean): string {
  return `${Math.round(windMph)} mph`;
}

// Convert wind direction in degrees to cardinal letters
export function getWindDirectionLabel(deg: number): string {
  const directions = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
  const val = Math.floor((deg / 22.5) + 0.5);
  return directions[val % 16];
}

// Map WMO codes to descriptions and tailwind colors
export interface WeatherCodeDetails {
  description: string;
  isRain: boolean;
  isSnow: boolean;
  isFog: boolean;
  severity: 'low' | 'medium' | 'high';
}

export function getWeatherCodeDetails(code: number): WeatherCodeDetails {
  // https://open-meteo.com/en/docs
  switch (code) {
    case 0:
      return { description: "Clear Sky", isRain: false, isSnow: false, isFog: false, severity: 'low' };
    case 1:
      return { description: "Mainly Clear", isRain: false, isSnow: false, isFog: false, severity: 'low' };
    case 2:
      return { description: "Partly Cloudy", isRain: false, isSnow: false, isFog: false, severity: 'low' };
    case 3:
      return { description: "Overcast", isRain: false, isSnow: false, isFog: false, severity: 'low' };
    case 45:
    case 48:
      return { description: "Foggy Conditions", isRain: false, isSnow: false, isFog: true, severity: 'medium' };
    case 51:
    case 53:
    case 55:
      return { description: "Light Drizzle", isRain: true, isSnow: false, isFog: false, severity: 'low' };
    case 56:
    case 57:
      return { description: "Freezing Drizzle", isRain: true, isSnow: true, isFog: false, severity: 'medium' };
    case 61:
      return { description: "Slight Rain", isRain: true, isSnow: false, isFog: false, severity: 'medium' };
    case 63:
      return { description: "Moderate Rain", isRain: true, isSnow: false, isFog: false, severity: 'medium' };
    case 65:
      return { description: "Heavy Rain", isRain: true, isSnow: false, isFog: false, severity: 'high' };
    case 66:
    case 67:
      return { description: "Freezing Rain", isRain: true, isSnow: true, isFog: false, severity: 'high' };
    case 71:
    case 73:
    case 75:
      return { description: "Snow Fall", isRain: false, isSnow: true, isFog: false, severity: 'high' };
    case 77:
      return { description: "Snow Grains", isRain: false, isSnow: true, isFog: false, severity: 'medium' };
    case 80:
    case 81:
    case 82:
      return { description: "Rain Showers", isRain: true, isSnow: false, isFog: false, severity: 'medium' };
    case 85:
    case 86:
      return { description: "Snow Showers", isRain: false, isSnow: true, isFog: false, severity: 'high' };
    case 95:
      return { description: "Thunderstorm", isRain: true, isSnow: false, isFog: false, severity: 'high' };
    case 96:
    case 99:
      return { description: "Thunderstorm with Hail", isRain: true, isSnow: true, isFog: false, severity: 'high' };
    default:
      return { description: "Unknown Weather", isRain: false, isSnow: false, isFog: false, severity: 'low' };
  }
}
