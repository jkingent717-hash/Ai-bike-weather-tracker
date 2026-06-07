import React, { useState, useRef, useEffect } from "react";
import { WeatherData } from "../types";
import { Sparkles, Send, Trash2, MapPin, Navigation, Compass, AlertCircle, Map, Bike, Coffee } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface AIAssistantCardProps {
  weather: WeatherData | null;
  isDarkMode?: boolean;
  lat: number | null;
  lon: number | null;
}

interface Message {
  id: string;
  role: "user" | "model";
  text: string;
  groundingLinks?: Array<{ title: string; uri: string }>;
}

export const AIAssistantCard: React.FC<AIAssistantCardProps> = ({
  weather,
  isDarkMode = true,
  lat,
  lon,
}) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "model",
      text: "👋 Hi! Ask me anything about bike routes, weather impacts, or local trails. I can also launch map utilities automatically based on your active coordinates!",
    },
  ]);
  const [userInput, setUserInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isSending]);

  const triggerSearchQuery = (prompt: string) => {
    if (isSending) return;
    sendMessageStream(prompt);
  };

  const sendMessageStream = async (queryText: string) => {
    if (!queryText.trim()) return;

    setErrorText(null);
    setIsSending(true);

    const userMsg: Message = {
      id: `user-${Date.now()}`,
      role: "user",
      text: queryText,
    };

    setMessages((prev) => [...prev, userMsg]);
    setUserInput("");

    try {
      const activeHistory = messages
        .filter((m) => m.id !== "welcome")
        .map((m) => ({
          role: m.role,
          text: m.text,
        }));

      const res = await fetch("/api/chat-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: queryText,
          history: activeHistory,
          weather: weather,
          lat: lat,
          lon: lon,
        }),
      });

      if (!res.ok) {
        let serverErr = "Connection interrupted. Let's try another prompt.";
        try {
          const errData = await res.json();
          if (errData && errData.error) {
            serverErr = errData.error;
          }
        } catch {}
        throw new Error(serverErr);
      }

      const data = await res.json();

      const links: Array<{ title: string; uri: string }> = [];
      if (data.groundingChunks && Array.isArray(data.groundingChunks)) {
        data.groundingChunks.forEach((chunk: any) => {
          if (chunk.maps?.uri) {
            links.push({
              title: chunk.maps.title || "Map Location",
              uri: chunk.maps.uri,
            });
          } else if (chunk.web?.uri) {
            links.push({
              title: chunk.web.title || "Web Link",
              uri: chunk.web.uri,
            });
          }
        });
      }

      const assistantMsg: Message = {
        id: `ai-${Date.now()}`,
        role: "model",
        text: data.text,
        groundingLinks: links.length > 0 ? links : undefined,
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      console.error(err);
      setErrorText(err.message || "Failed to reach live AI Coach. Try checking local signals.");
    } finally {
      setIsSending(false);
    }
  };

  const handleClearHistory = () => {
    setMessages([
      {
        id: "welcome",
        role: "model",
        text: "👋 Hi! Ask me anything about bike routes, weather impacts, or local trails. I can also launch map utilities automatically based on your active coordinates!",
      },
    ]);
    setErrorText(null);
  };

  const mapLat = lat || 37.7749;
  const mapLon = lon || -122.4194;

  const quickLaunchers = [
    {
      title: "🛠️ Repair Shops",
      desc: "Instant breakdown assistance",
      color: "bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20",
      url: `https://www.google.com/maps/search/bike+repair+shops/@${mapLat},${mapLon},13z`
    },
    {
      title: "☕ Cyclist Cafes",
      desc: "Stopovers & coffee stations",
      color: "bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20",
      url: `https://www.google.com/maps/search/cafes+near+me/@${mapLat},${mapLon},13z`
    },
    {
      title: "🛣️ Paved Bike Paths",
      desc: "Find safest scenic routes",
      color: "bg-indigo-500/10 border-indigo-500/20 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/20",
      url: `https://www.google.com/maps/search/bike+paths+or+cycling+trails/@${mapLat},${mapLon},13z`
    }
  ];

  return (
    <div className="flex flex-col h-[520px] rounded-2xl overflow-hidden relative">
      
      {/* 1. Quick Map deep-link Launchpad (Highly user friendly and always works!) */}
      <div className={`p-4 border-b flex flex-col gap-2 ${
        isDarkMode ? "bg-slate-950/40 border-slate-800" : "bg-slate-50 border-slate-150"
      }`}>
        <div className="flex items-center justify-between">
          <span className={`text-[10px] font-black uppercase tracking-wider ${isDarkMode ? "text-slate-400" : "text-slate-550"}`}>
            🗺️ Instant GPS Maps Launchpad
          </span>
          {messages.length > 1 && (
            <button
              onClick={handleClearHistory}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                isDarkMode ? "text-slate-500 hover:text-slate-200 hover:bg-slate-800" : "text-slate-450 hover:text-red-600 hover:bg-slate-100"
              }`}
              title="Clear Chat Conversation"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {quickLaunchers.map((launcher, key) => (
            <a
              key={key}
              href={launcher.url}
              target="_blank"
              rel="noopener noreferrer"
              className={`p-2 rounded-xl border text-left transition-all ${launcher.color}`}
            >
              <div className="text-xs font-black tracking-tight">{launcher.title}</div>
              <div className={`text-[9px] font-medium leading-none mt-1 opacity-80`}>{launcher.desc}</div>
            </a>
          ))}
        </div>
      </div>

      {/* 2. Scrollable chat flow panel */}
      <div
        className={`flex-1 overflow-y-auto p-4 space-y-3.5 ${
          isDarkMode ? "bg-slate-900/40" : "bg-slate-50/20"
        }`}
        style={{ scrollbarWidth: "thin" }}
      >
        <AnimatePresence initial={false}>
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
            >
              <div
                className={`max-w-[88%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed font-medium transition-all ${
                  msg.role === "user"
                    ? "bg-purple-600 text-white rounded-tr-none shadow"
                    : isDarkMode
                    ? "bg-slate-800/85 border border-slate-850 text-slate-100 rounded-tl-none"
                    : "bg-white border border-slate-150 text-slate-850 rounded-tl-none shadow-sm"
                }`}
              >
                {msg.text}

                {/* Interactive map hooks inside bubble */}
                {msg.groundingLinks && msg.groundingLinks.length > 0 && (
                  <div className={`mt-3 pt-2.5 border-t ${isDarkMode ? "border-slate-700/60" : "border-slate-105"}`}>
                    <span className="text-[9px] font-black uppercase text-emerald-500 block mb-1.5">
                      🗺️ Dynamic Maps Results:
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {msg.groundingLinks.map((link, idx) => (
                        <a
                          key={idx}
                          href={link.uri}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-500/10 hover:bg-emerald-500/25 border border-emerald-500/20 rounded-lg text-[9px] font-black uppercase tracking-wide text-emerald-400 cursor-pointer transition-colors"
                        >
                          <MapPin className="w-2.5 h-2.5" />
                          <span>{link.title}</span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {isSending && (
          <div className="flex flex-col items-start">
            <div className={`px-3 py-2 rounded-2xl rounded-tl-none flex items-center gap-1.5 text-[10px] font-bold ${
              isDarkMode ? "bg-slate-800/40 text-slate-400 border border-slate-850" : "bg-white text-slate-500 border border-slate-150 shadow-sm"
            }`}>
              <div className="w-1.5 h-1.5 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
              <div className="w-1.5 h-1.5 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
              <div className="w-1.5 h-1.5 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
              <span className="italic text-slate-400">Scouting local terrain coordinates...</span>
            </div>
          </div>
        )}

        {errorText && (
          <div className="flex items-center gap-2 text-rose-500 text-[10px] p-2.5 bg-rose-500/5 rounded-xl border border-rose-500/10">
            <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
            <span>{errorText}</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* 3. Starter Suggestions if empty */}
      {messages.length === 1 && (
        <div className={`px-4 py-3 border-t ${
          isDarkMode ? "border-slate-800/40 bg-slate-950/20" : "border-slate-150 bg-slate-50/20"
        }`}>
          <div className={`flex items-center gap-1.5 text-[9px] font-black uppercase tracking-wider mb-2 ${isDarkMode ? "text-slate-500" : "text-slate-450"}`}>
            <Compass className="w-3.5 h-3.5 text-purple-400" />
            <span>Quick Query Suggestions:</span>
          </div>
          <div className="flex flex-wrap gap-1">
            <button
              onClick={() => triggerSearchQuery("Paved cycling trails or bike paths here")}
              className={`p-1.5 text-[9px] font-bold border rounded-lg cursor-pointer ${
                isDarkMode ? "bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-850" : "bg-white border-slate-205 text-slate-700 hover:bg-slate-50"
              }`}
            >
              🚴 Find Paved Bike Paths
            </button>
            <button
              onClick={() => triggerSearchQuery("Bicycle repair shops & alignment service near here")}
              className={`p-1.5 text-[9px] font-bold border rounded-lg cursor-pointer ${
                isDarkMode ? "bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-850" : "bg-white border-slate-205 text-slate-700 hover:bg-slate-50"
              }`}
            >
              🔧 Repair Shops Near Me
            </button>
            <button
              onClick={() => triggerSearchQuery("Cozy bike-friendly coffee cafes nearby")}
              className={`p-1.5 text-[9px] font-bold border rounded-lg cursor-pointer ${
                isDarkMode ? "bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-850" : "bg-white border-slate-205 text-slate-700 hover:bg-slate-50"
              }`}
            >
              ☕ Best Cycling Cafes
            </button>
          </div>
        </div>
      )}

      {/* 4. Chat input container */}
      <div className={`p-3 border-t ${isDarkMode ? "border-slate-800/80 bg-slate-950/40" : "border-slate-150 bg-white"}`}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessageStream(userInput);
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            placeholder={isSending ? "Synthesizing route map..." : "Ask coffee spots, trail paths, repair guides..."}
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            disabled={isSending}
            className={`flex-1 text-xs px-3.5 py-2.5 rounded-full border focus:outline-none transition-all ${
              isDarkMode
                ? "bg-slate-950 border-slate-850 text-slate-100 focus:border-purple-500/50"
                : "bg-slate-50 border-slate-200 text-slate-900 focus:border-purple-500/50"
            }`}
            id="chat-query-input-spot"
          />
          <button
            type="submit"
            disabled={!userInput.trim() || isSending}
            className={`p-2.5 rounded-full flex items-center justify-center transition-all ${
              !userInput.trim() || isSending
                ? "bg-slate-800/30 text-slate-550 cursor-not-allowed"
                : "bg-purple-600 text-white hover:bg-purple-500 cursor-pointer shadow active:scale-95"
            }`}
            id="send-msg-action-trigger"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>

    </div>
  );
};
