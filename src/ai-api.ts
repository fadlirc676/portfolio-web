import { api } from './http-api';
import { conversationContext, type ChatMessage } from './chat-context';
export { api } from './http-api';
export type { ChatMessage } from './chat-context';
export interface AiSettings { enabled: boolean; model: string; baseUrl: string; maxTokens: number; dailyLimit: number; knowledge: string; hasKey: boolean; }
export async function askTwin(messages: ChatMessage[]) {
  return api<{ answer: string }>('/api/twin/chat', 'POST', { messages: conversationContext(messages) });
}
