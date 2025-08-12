'use client';

import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { 
  Mic, 
  MicOff, 
  Phone, 
  PhoneOff, 
  Loader2, 
  Volume2, 
  VolumeX,
  Activity,
  AlertCircle
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useWebSocket } from '@/hooks/use-websocket';
import { useAudioRecorder } from '@/hooks/use-audio-recorder';
import { cn, generateId } from '@/lib/utils';
import type { VoiceMessage, WebSocketMessage } from '@/types/voice-agent';

interface VoiceAgentProps {
  wsUrl?: string;
  className?: string;
}

export default function VoiceAgent({ 
  wsUrl = 'ws://localhost:8000/ws/voice',
  className 
}: VoiceAgentProps) {
  const [messages, setMessages] = useState<VoiceMessage[]>([]);
  const [currentTranscript, setCurrentTranscript] = useState('');
  const [isAISpeaking, setIsAISpeaking] = useState(false);

  const { connectionState, lastMessage, connect, disconnect, sendMessage, isConnected } = useWebSocket(wsUrl);
  const { audioState, startRecording, stopRecording, playAudio, isSupported } = useAudioRecorder();

  // Handle WebSocket messages
  useEffect(() => {
    if (!lastMessage) return;

    const handleMessage = async (message: WebSocketMessage) => {
      switch (message.type) {
        case 'transcript':
          if (message.text) {
            setCurrentTranscript(message.text);
            setMessages(prev => {
              const newMessage: VoiceMessage = {
                id: generateId(),
                type: 'user',
                content: message.text!,
                timestamp: new Date()
              };
              return [...prev, newMessage];
            });
          }
          break;

        case 'response':
          if (message.text) {
            setMessages(prev => {
              const newMessage: VoiceMessage = {
                id: generateId(),
                type: 'assistant',
                content: message.text!,
                timestamp: new Date()
              };
              return [...prev, newMessage];
            });
          }
          break;

        case 'audio':
          if (message.audio) {
            setIsAISpeaking(true);
            await playAudio(message.audio);
          }
          break;

        case 'speaking_start':
          setIsAISpeaking(true);
          break;

        case 'speaking_end':
          setIsAISpeaking(false);
          break;

        case 'error':
          console.error('Voice agent error:', message.message);
          break;

        case 'ready':
          console.log('Voice agent ready');
          break;
      }
    };

    handleMessage(lastMessage);
  }, [lastMessage, playAudio]);

  // Audio recording with real-time streaming
  const handleStartListening = useCallback(async () => {
    if (!isConnected) return;

    try {
      await startRecording((audioChunk: Blob) => {
        // Convert audio chunk to base64 and send to server
        const reader = new FileReader();
        reader.onload = () => {
          if (reader.result && typeof reader.result === 'string') {
            const base64Audio = reader.result.split(',')[1]; // Remove data URL prefix
            sendMessage({
              type: 'audio',
              data: base64Audio,
                            format: 'webm'
            });
          }
        };
        reader.readAsDataURL(audioChunk);
      });
    } catch (error) {
      console.error('Failed to start listening:', error);
    }
  }, [isConnected, startRecording, sendMessage]);

  const handleStopListening = useCallback(() => {
    stopRecording();
    setCurrentTranscript('');
  }, [stopRecording]);

  const toggleConnection = useCallback(async () => {
    if (isConnected) {
      handleStopListening();
      disconnect();
    } else {
      await connect();
    }
  }, [isConnected, connect, disconnect, handleStopListening]);

  const toggleListening = useCallback(() => {
    if (audioState.isRecording) {
      handleStopListening();
    } else {
      handleStartListening();
    }
  }, [audioState.isRecording, handleStartListening, handleStopListening]);

  // Connection status indicator
  const connectionStatusConfig = useMemo(() => {
    switch (connectionState.status) {
      case 'connected':
        return { color: 'text-green-600 bg-green-50', text: 'Connected' };
      case 'connecting':
        return { color: 'text-yellow-600 bg-yellow-50', text: 'Connecting...' };
      case 'error':
        return { color: 'text-red-600 bg-red-50', text: 'Connection Error' };
      default:
        return { color: 'text-gray-600 bg-gray-50', text: 'Disconnected' };
    }
  }, [connectionState.status]);

  // Volume visualization
  const volumeBars = useMemo(() => {
    const barCount = 5;
    const activeCount = Math.ceil(audioState.volume * barCount);
    
    return Array.from({ length: barCount }, (_, i) => (
      <div
        key={i}
        className={cn(
          'w-1 transition-all duration-75 rounded-full',
          i < activeCount 
            ? 'bg-blue-500 h-8' 
            : 'bg-gray-300 h-2'
        )}
      />
    ));
  }, [audioState.volume]);

  if (!isSupported) {
    return (
      <Card className={cn('w-full max-w-2xl', className)}>
        <CardContent className="flex items-center justify-center p-8">
          <div className="text-center">
            <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <p className="text-lg font-medium text-red-700">Not Supported</p>
            <p className="text-sm text-gray-600 mt-2">
              Your browser doesn&apos;t support audio recording. Please use a modern browser.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className={cn('min-h-screen bg-gradient-to-br from-indigo-50 via-white to-cyan-50', className)}>
      <div className="container mx-auto px-4 py-8 flex items-center justify-center min-h-screen">
        <Card className="w-full max-w-4xl shadow-2xl">
          <CardHeader className="text-center pb-6">
            <CardTitle className="text-4xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
              AI Voice Agent
            </CardTitle>
            <CardDescription className="text-lg mt-2">
              Have a natural conversation with AI using your voice
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Status Bar */}
            <div className="flex justify-center items-center space-x-6">
              <div className={cn(
                'flex items-center space-x-2 px-4 py-2 rounded-full transition-all',
                connectionStatusConfig.color
              )}>
                <div className={cn(
                  'w-2 h-2 rounded-full',
                  connectionState.status === 'connected' ? 'bg-green-500' :
                  connectionState.status === 'connecting' ? 'bg-yellow-500 animate-pulse' :
                  connectionState.status === 'error' ? 'bg-red-500' : 'bg-gray-400'
                )} />
                <span className="text-sm font-medium">
                  {connectionStatusConfig.text}
                </span>
              </div>

              {audioState.isRecording && (
                <div className="flex items-center space-x-2 px-4 py-2 rounded-full bg-blue-50 text-blue-700">
                  <Activity className="w-4 h-4" />
                  <span className="text-sm font-medium">Recording</span>
                </div>
              )}

              {isAISpeaking && (
                <div className="flex items-center space-x-2 px-4 py-2 rounded-full bg-purple-50 text-purple-700">
                  <Volume2 className="w-4 h-4" />
                  <span className="text-sm font-medium">AI Speaking</span>
                </div>
              )}
            </div>

            {/* Volume Visualization */}
            {audioState.isRecording && (
              <div className="flex justify-center items-end space-x-1 h-12">
                {volumeBars}
              </div>
            )}

            {/* Current Transcript */}
            {currentTranscript && (
              <Card className="bg-blue-50 border-blue-200">
                <CardContent className="p-4">
                  <p className="text-sm font-medium text-blue-700 mb-1">Live Transcript:</p>
                  <p className="text-blue-900">{currentTranscript}</p>
                </CardContent>
              </Card>
            )}

            {/* Conversation History */}
            <div className="space-y-4 max-h-96 overflow-y-auto rounded-lg border bg-gray-50/50 p-4">
              {messages.length === 0 ? (
                <div className="text-center py-8">
                  <div className="w-16 h-16 bg-gradient-to-br from-indigo-100 to-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Mic className="w-8 h-8 text-indigo-600" />
                  </div>
                  <p className="text-gray-500 text-lg">No conversation yet</p>
                  <p className="text-gray-400 text-sm mt-1">
                    Connect and start talking to begin
                  </p>
                </div>
              ) : (
                messages.map((message) => (
                  <div
                    key={message.id}
                    className={cn(
                      'flex w-full',
                      message.type === 'user' ? 'justify-end' : 'justify-start'
                    )}
                  >
                    <div
                      className={cn(
                        'max-w-[80%] rounded-2xl px-4 py-3 shadow-sm',
                        message.type === 'user'
                          ? 'bg-indigo-600 text-white'
                          : 'bg-white text-gray-800 border'
                      )}
                    >
                      <p className="text-sm leading-relaxed">{message.content}</p>
                      <p
                        className={cn(
                          'text-xs mt-2 opacity-70',
                          message.type === 'user' ? 'text-indigo-200' : 'text-gray-500'
                        )}
                      >
                        {message.timestamp.toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Error Display */}
            {connectionState.error && (
              <Card className="bg-red-50 border-red-200">
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <AlertCircle className="w-5 h-5 text-red-600" />
                    <p className="text-red-800 font-medium">Connection Error</p>
                  </div>
                  <p className="text-red-700 text-sm mt-1">{connectionState.error}</p>
                </CardContent>
              </Card>
            )}

            {/* Control Buttons */}
            <div className="flex justify-center space-x-4 pt-4">
              <Button
                onClick={toggleConnection}
                variant={isConnected ? 'destructive' : 'default'}
                size="lg"
                disabled={connectionState.status === 'connecting'}
                className="flex items-center space-x-2 min-w-[140px]"
              >
                {connectionState.status === 'connecting' ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Connecting...</span>
                  </>
                ) : isConnected ? (
                  <>
                    <PhoneOff className="w-5 h-5" />
                    <span>Disconnect</span>
                  </>
                ) : (
                  <>
                    <Phone className="w-5 h-5" />
                    <span>Connect</span>
                  </>
                )}
              </Button>

              {isConnected && (
                <Button
                  onClick={toggleListening}
                  variant={audioState.isRecording ? 'destructive' : 'secondary'}
                  size="lg"
                  disabled={isAISpeaking}
                  className="flex items-center space-x-2 min-w-[120px]"
                >
                  {audioState.isRecording ? (
                    <>
                      <MicOff className="w-5 h-5" />
                      <span>Stop</span>
                    </>
                  ) : isAISpeaking ? (
                    <>
                      <VolumeX className="w-5 h-5" />
                      <span>AI Speaking</span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-5 h-5" />
                      <span>Talk</span>
                    </>
                  )}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}