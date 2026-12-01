import { request } from "./client";

interface ServerMessage {
  tone: string;
  text: string;
}

export async function getServerMessages() {
  const { messages } = await request<{ messages: ServerMessage[] }>("/api/messages");
  return messages;
}
