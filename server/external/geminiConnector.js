import "dotenv/config";
import { OpenRouter } from "@openrouter/sdk";

const openrouter = new OpenRouter({
  apiKey: process.env.GOOGLE_API_KEY,
});

export const interactionWithGemini = async () => {
  // const response = await openrouter.chat.send({
  //   chatRequest: {
  //     model: "google/gemini-2.5-flash",
  //     messages: [
  //       {
  //         role: "user",
  //         content: "Explain how AI works in a few words",
  //       },
  //     ],
  //   },
  // });
  console.log(response.choices[0].message)
  return response;
};