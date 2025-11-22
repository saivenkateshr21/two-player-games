import { GoogleGenAI } from "@google/genai";

// Initialize the Gemini API client
// process.env.API_KEY is injected by the environment
const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

const SYSTEM_INSTRUCTION = `
You are an energetic, witty e-sports commentator watching a casual game.
Your goal is to provide a very short (1 sentence) reaction to the current move.
- Be enthusiastic or dramatically suspenseful.
- Briefly comment on the strategy.
- Keep it under 20 words.
`;

const FALLBACK_COMMENTS = [
  "That's a bold strategy!",
  "I didn't see that coming.",
  "The tension is palpable.",
  "A calculated risk!",
  "This is getting interesting.",
  "What a play!",
  "Playing the long game, I see.",
  "Classic move.",
  "The crowd goes wild!",
  "Unbelievable scenes!"
];

// Track the last call time to enforce a hard limit on frequency
let lastCallTime = 0;
// Minimum 3.5 seconds between API calls to respect standard free tier limits
const MIN_CALL_INTERVAL = 3500; 

export const getGameCommentary = async (
  gameName: string,
  boardState: string,
  lastAction: string
): Promise<string> => {
  if (!apiKey) return "Commentary unavailable (API Key missing).";

  // 1. Client-side Throttle:
  // If we called the API too recently, just return a local fallback immediately.
  const now = Date.now();
  if (now - lastCallTime < MIN_CALL_INTERVAL) {
    // Silent fallback to save quota
    return FALLBACK_COMMENTS[Math.floor(Math.random() * FALLBACK_COMMENTS.length)];
  }

  try {
    lastCallTime = now;

    const prompt = `
      Game: ${gameName}
      Current Board State: ${boardState}
      Last Action: ${lastAction}
      
      React to this move!
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.8,
        maxOutputTokens: 60,
      }
    });

    if (response.text) {
      return response.text;
    }
    
    return FALLBACK_COMMENTS[Math.floor(Math.random() * FALLBACK_COMMENTS.length)];

  } catch (error: any) {
    // 2. Error Handling:
    // Catch 429 (Too Many Requests) specifically to avoid console spam
    if (error?.status === 429 || error?.message?.includes('429')) {
      console.warn("Gemini API Quota Exceeded (429). Switching to fallback commentary.");
      // Add a penalty to the timer to let the quota cool down
      lastCallTime = Date.now() + 10000; 
      return "So fast! I can barely keep up with this pace!";
    }

    console.error("Gemini API Error:", error);
    return "Technical difficulties at the commentary booth!";
  }
};