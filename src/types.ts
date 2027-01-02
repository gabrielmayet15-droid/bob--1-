export type BobMode = 'regular' | 'pro';

export type BobMood =
  | 'idle'
  | 'listening'
  | 'thinking'
  | 'talking'
  | 'happy'
  | 'unsure'
  | 'sleepy';

export type AppView = 'chat' | 'why';

export type SiteLanguage = 'en' | 'fr' | 'it' | 'es' | 'zh' | 'ja';

export type ThemePreference =
  | 'auto'
  | 'default'
  | 'winter'
  | 'christmas'
  | 'easter'
  | 'summer'
  | 'halloween';

export interface GroundingSource {
  title: string;
  url: string;
}

export interface ChatAttachment {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  data?: string; // base64 without prefix (for small inline files)
  uploadId?: string; // server-side chunked upload ID (for large files up to 5 GB)
  previewUrl?: string; // optional data URL for image thumbnails in UI
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: number;
  mode?: BobMode;
  sources?: GroundingSource[];
  attachments?: Array<Pick<ChatAttachment, 'id' | 'name' | 'mimeType' | 'size' | 'previewUrl'>>;
  error?: boolean;
  searching?: boolean;
  stopped?: boolean;
}

export interface ChatSession {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
}
