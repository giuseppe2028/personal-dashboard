import { GoogleGenAI } from '@google/genai';

const API_KEY = process.env.GOOGLE_API_KEY;
const ai = new GoogleGenAI({API_KEY});

export const interaction = await ai.interactions.create({
  model: "gemini-3.8-flash",
  input: "Explain how AI works in a few words",
});
console.log(interaction.output_text);

