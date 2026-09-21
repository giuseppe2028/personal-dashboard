import { INSERTMEALGEMINIMESSAGE } from "../util/constVar.js";
import { interactionWithGemini } from "./geminiConnector.js";

let messages = [
  {
    "role": "system",
    "content":INSERTMEALGEMINIMESSAGE
  }
]; 


export const interactWithGemini = async (inputMessage) =>{
  messages = [...messages,{"role":"user", "content":inputMessage}]; 
  return fromStringToJson(interactionWithGemini(messages).choices[0].message.content);;
}