import { useEffect, useRef, useState, type FormEvent } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { ArrowUpRight, Send, Sparkles, X, RotateCcw } from 'lucide-react';
import { askTwin, type ChatMessage } from './ai-api';
import { Notice } from './ui';
import { twinPrompts } from './twin-prompts';

export type TwinLaunch = { trigger: HTMLButtonElement; question?: string };

export default function AiTwin({ launch, onClose }: { launch: TwinLaunch | null; onClose: () => void }) {
  const open = launch !== null;
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const transcript = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const container = transcript.current;
    if (open && container) container.scrollTop = container.scrollHeight;
  }, [messages, busy, open]);

  async function send() {
    const trimmed = text.trim();
    if (busy || !trimmed) return;

    const next: ChatMessage[] = [...messages, { role: 'user', content: trimmed }];
    setMessages(next);
    setText('');
    setBusy(true);
    setError('');
    try {
      const result = await askTwin(next);
      setMessages([...next, { role: 'assistant', content: result.answer }]);
    } catch (value) {
      setMessages(messages);
      setText(draft => draft || trimmed);
      setError(value instanceof Error ? value.message : 'AI belum dapat dihubungi.');
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void send();
  }

  function reset() {
    setMessages([]);
    setText('');
    setError('');
    input.current?.focus();
  }

  return <Dialog.Root open={open} onOpenChange={nextOpen => { if (!nextOpen) onClose(); }}>
    <Dialog.Portal>
      <Dialog.Overlay className="dialog-overlay twin-overlay"/>
      <Dialog.Content className="twin-panel" data-thinking={busy} onOpenAutoFocus={event => {
        opener.current = launch?.trigger ?? null;
        if (launch?.question) {
          setText(launch.question);
          if (launch.trigger.matches(':focus-visible') && input.current) {
            event.preventDefault();
            input.current.focus({ preventScroll: true });
          }
        }
      }} onCloseAutoFocus={event => {
        const target = opener.current?.isConnected ? opener.current : document.querySelector<HTMLElement>('.portfolio-ask');
        if (target) {
          event.preventDefault();
          target.focus({ preventScroll: true });
        }
      }}>
        <header className="twin-header">
          <span className="twin-avatar" aria-hidden="true"><Sparkles size={19}/></span>
          <div>
            <Dialog.Title>AI Twin</Dialog.Title>
            <Dialog.Description>Asisten AI untuk portfolio dan pengalaman pemiliknya.</Dialog.Description>
          </div>
          <Dialog.Close className="icon-button" aria-label="Tutup AI Twin"><X size={19} aria-hidden="true"/></Dialog.Close>
        </header>

        <div className="twin-messages" ref={transcript}>
          {messages.length === 0 && <div className="twin-welcome">
            <div className="twin-greeting">
              <h3>Kenalan dulu.</h3>
              <p>Pilih topik atau mulai dari pertanyaanmu sendiri.</p>
              <div className="twin-orb" aria-hidden="true">
                <i/><i/><span><Sparkles size={27}/></span>
              </div>
            </div>
            <div className="twin-suggestions" aria-label="Contoh pertanyaan">
              {twinPrompts.map(({ Icon, question }) => <button type="button" key={question} disabled={busy} onClick={() => {
                setText(question);
                input.current?.focus({ preventScroll: true });
              }}>
                <Icon size={17} aria-hidden="true"/><span>{question}</span><ArrowUpRight size={15} aria-hidden="true"/>
              </button>)}
            </div>
          </div>}
          <div className="twin-log" role="log" aria-label="Percakapan" aria-live="polite">
            {messages.map((message, index) => <div className={`chat-message chat-${message.role}`} key={index}>
              <small>{message.role === 'user' ? 'Kamu' : 'AI Twin'}</small>
              <p>{message.content}</p>
            </div>)}
          </div>
          {busy && <p className="twin-thinking" role="status"><span className="typing-dots" aria-hidden="true"><i/><i/><i/></span> Sedang menyusun jawaban…</p>}
        </div>

        <div className="twin-composer">
          {error && <Notice error>{error}</Notice>}
          <form onSubmit={submit}>
            <input ref={input} aria-label="Pesan untuk AI Twin" placeholder="Tanya tentang saya…" maxLength={1500} value={text} onChange={event => setText(event.target.value)} readOnly={busy}/>
            <button className="icon-button twin-send" type="submit" aria-label="Kirim pesan" disabled={busy || !text.trim()}><Send size={17} aria-hidden="true"/></button>
          </form>
          <div className="twin-disclosure">
            <span>Jawaban bisa keliru. Pertanyaan dikirim ke penyedia AI.</span>
            {messages.length > 0 && <button type="button" aria-label="Hapus percakapan di sesi ini" disabled={busy} onClick={reset}><RotateCcw size={16} aria-hidden="true"/></button>}
          </div>
        </div>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
