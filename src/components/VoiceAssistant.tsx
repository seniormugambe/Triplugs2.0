import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Mic, MicOff, Volume2, Loader2, MessageSquare } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/db/supabase';
import { toast } from 'sonner';

export function VoiceAssistant() {
  const { user } = useAuth();
  const [recording, setRecording] = useState(false);
  const [loading, setLoading] = useState(false);
  const [conversationHistory, setConversationHistory] = useState<any[]>([]);
  const [currentAudio, setCurrentAudio] = useState<HTMLAudioElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm'
      });

      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        await processAudio(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setRecording(true);
      toast.success('Recording started - speak now');
    } catch (error) {
      console.error('Recording error:', error);
      toast.error('Failed to start recording');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
    }
  };

  const processAudio = async (audioBlob: Blob) => {
    if (!user) {
      toast.error('Please sign in to use voice assistant');
      return;
    }

    setLoading(true);
    try {
      // Convert blob to base64
      const reader = new FileReader();
      reader.readAsDataURL(audioBlob);
      
      const audioData = await new Promise<string>((resolve) => {
        reader.onloadend = () => resolve(reader.result as string);
      });

      // Get user location if available
      let latitude = null;
      let longitude = null;
      if (navigator.geolocation) {
        const position = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5000 });
        }).catch(() => null);
        
        if (position) {
          latitude = position.coords.latitude;
          longitude = position.coords.longitude;
        }
      }

      const { data, error } = await supabase.functions.invoke('voice-assistant', {
        body: {
          audioData,
          userId: user.id,
          conversationHistory,
          latitude,
          longitude
        }
      });

      if (error) {
        const errorMsg = await error?.context?.text();
        throw new Error(errorMsg || error.message);
      }

      // Update conversation history
      setConversationHistory(data.conversationContext || []);

      // Play response audio if available
      if (data.responseAudioUrl) {
        const audio = new Audio(data.responseAudioUrl);
        setCurrentAudio(audio);
        audio.play();
        audio.onended = () => setCurrentAudio(null);
      }

      toast.success('Response received');
    } catch (error: any) {
      console.error('Voice assistant error:', error);
      toast.error(error.message || 'Failed to process voice');
    } finally {
      setLoading(false);
    }
  };

  const stopAudio = () => {
    if (currentAudio) {
      currentAudio.pause();
      currentAudio.currentTime = 0;
      setCurrentAudio(null);
    }
  };

  useEffect(() => {
    return () => {
      stopAudio();
      if (recording) {
        stopRecording();
      }
    };
  }, []);

  return (
    <div className="space-y-6">
      <Card className="border-2 border-secondary/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mic className="h-5 w-5 text-secondary" />
            Voice Assistant - Hands-Free Travel Guide
          </CardTitle>
          <CardDescription>
            Ask questions naturally while exploring - get instant answers with voice responses
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Recording Interface */}
          <div className="flex flex-col items-center gap-4 py-8">
            {loading ? (
              <div className="flex flex-col items-center gap-4">
                <Loader2 className="h-16 w-16 animate-spin text-primary" />
                <p className="text-sm text-muted-foreground">Processing your request...</p>
              </div>
            ) : recording ? (
              <div className="flex flex-col items-center gap-4">
                <div className="relative">
                  <div className="absolute inset-0 animate-ping">
                    <div className="h-24 w-24 rounded-full bg-red-500 opacity-75" />
                  </div>
                  <Button
                    size="lg"
                    variant="destructive"
                    className="h-24 w-24 rounded-full relative z-10"
                    onClick={stopRecording}
                  >
                    <MicOff className="h-8 w-8" />
                  </Button>
                </div>
                <Badge variant="destructive" className="text-base px-4 py-2">
                  Recording... Tap to stop
                </Badge>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-4">
                <Button
                  size="lg"
                  className="h-24 w-24 rounded-full"
                  onClick={startRecording}
                  disabled={!user}
                >
                  <Mic className="h-8 w-8" />
                </Button>
                <p className="text-sm text-muted-foreground">
                  {user ? 'Tap to start speaking' : 'Sign in to use voice assistant'}
                </p>
              </div>
            )}

            {currentAudio && (
              <div className="flex items-center gap-2 mt-4">
                <Volume2 className="h-5 w-5 text-primary animate-pulse" />
                <span className="text-sm">Playing response...</span>
                <Button size="sm" variant="outline" onClick={stopAudio}>
                  Stop
                </Button>
              </div>
            )}
          </div>

          {/* Example Questions */}
          <div className="border-t pt-4">
            <h4 className="text-sm font-semibold mb-3">Try asking:</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {[
                "What's the story behind this fountain?",
                "Where's the nearest restaurant?",
                "Tell me about this neighborhood",
                "What are the best local dishes?",
                "How do I get to the museum?",
                "What's the weather like today?"
              ].map((question, i) => (
                <Badge key={i} variant="outline" className="text-xs py-2 justify-start">
                  <MessageSquare className="h-3 w-3 mr-2" />
                  {question}
                </Badge>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Conversation History */}
      {conversationHistory.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Conversation History</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {conversationHistory.map((msg, index) => (
                <div
                  key={index}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[80%] rounded-lg p-3 ${
                      msg.role === 'user'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted'
                    }`}
                  >
                    <p className="text-sm whitespace-pre-wrap">{msg.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
