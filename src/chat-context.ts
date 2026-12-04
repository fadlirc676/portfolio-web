export interface ChatMessage { role: 'user' | 'assistant'; content: string; }
// Keep full replies in the UI, but bound the history sent back to the provider.
export function conversationContext(messages: ChatMessage[]): ChatMessage[] {
  let remaining = 8000; const context: ChatMessage[] = [];
  for (const message of messages.slice(-8).reverse()) {
    const content = message.content.slice(0, 1500);
    if (content.length > remaining) break;
    context.unshift({ role: message.role, content }); remaining -= content.length;
  }
  return context;
}
