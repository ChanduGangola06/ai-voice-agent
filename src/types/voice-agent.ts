export interface VoiceMessage {
  id: string;
  type: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  audioUrl?: string;
}

export interface WebSocketMessage {
  type: 'transcript' | 'response' | 'audio' | 'speaking_start' | 'speaking_end' | 'error' | 'ready';
  text?: string;
  audio?: string;
  data?: string;
  message?: string;
  sample_rate?: number;
  num_channels?: number;
  format?: string;
}

export interface VoiceAgentConfig {
  wsUrl: string;
  autoConnect?: boolean;
  enableVAD?: boolean;
  audioConstraints?: MediaStreamConstraints;
}

export interface ConnectionState {
  status: 'disconnected' | 'connecting' | 'connected' | 'error';
  error?: string;
}

export interface AudioState {
  isRecording: boolean;
  isPlaying: boolean;
  volume: number;
  duration: number;
}