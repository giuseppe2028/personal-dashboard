import "dotenv/config";
import { OpenRouter } from "@openrouter/sdk";
import { fromStringToJson } from "../factory/MealFactory.js";

const openrouter = new OpenRouter({
  apiKey: process.env.GOOGLE_API_KEY,
});

export const interactionWithGemini = async (messages) => {
  const response = await openrouter.chat.send({
    chatRequest: {
      model: "google/gemini-2.5-flash",
      messages: messages
    },
  });
  console.log("gemini response");
  
  return response;
};