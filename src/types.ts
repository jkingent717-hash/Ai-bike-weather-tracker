export type BikeStyle = 'road' | 'gravel' | 'commute' | 'casual' | 'emtb';

export interface RiderProfile {
  name: string;
  experienceLevel: 'casual' | 'enthusiast' | 'racer';
  customNotes: string;
  bikeModel: string;
  clothingPreference: string;
  isRegistered: boolean;
}

export interface RiderPreferences {
  bikeStyle: BikeStyle;
  minTemp: number; // in °F
  maxTemp: number;
  maxWind: number; // in mph
  maxRainChance: number; // %
  useImperial?: boolean;
  profile?: RiderProfile;
}

export interface CurrentWeather {
  temperature: number;
  windSpeed: number;
  windDirection: number;
  humidity: number;
  precipitation: number;
  weatherCode: number;
  apparentTemperature: number;
  uvIndex: number;
  timestamp: string;
}

export interface HourlyForecast {
  time: string[];
  temperature: number[];
  apparentTemperature: number[];
  precipitationProbability: number[];
  precipitation: number[];
  windSpeed: number[];
  weatherCode: number[];
  uvIndex: number[];
}

export interface DailyForecast {
  time: string[];
  weatherCode: number[];
  temperatureMax: number[];
  temperatureMin: number[];
  precipitationSum: number[];
  precipitationProbability: number[];
  windSpeedMax: number[];
}

export interface WeatherData {
  city: string;
  lat: number;
  lon: number;
  current: CurrentWeather;
  hourly: HourlyForecast;
  daily: DailyForecast;
}

export interface GeminiRiderResponse {
  verdict: 'Excellent' | 'Good' | 'Marginal' | 'Challenging' | 'Dangerous';
  verdictColor: string; // e.g. emerald, amber, rose
  summary: string;
  bestTimeWindow: string;
  clothing: string[];
  safetyWarnings: string[];
  hourlySuitability: Array<{
    hour: string;
    score: number; // 0 to 100
    reason: string;
  }>;
  isFallback?: boolean;
}
