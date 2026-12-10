'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createBrowserSpeechRecognition,
  isBrowserSpeechRecognitionSupported,
  mapSpeechErrorToUserMessage,
  type BrowserSpeechRecognition,
} from '@/features/trips/services/voice-recognition.service';
import type { VoiceRecognitionState } from '@/features/trips/types';

export interface UseVoiceRecognitionOptions {
  onTranscriptRecognized: (transcript: string, isMock: boolean) => void;
}

export function useVoiceRecognition({
  onTranscriptRecognized,
}: UseVoiceRecognitionOptions) {
  const [voiceState, setVoiceState] =
    useState<VoiceRecognitionState>('LISTENING');
  const [transcript, setTranscript] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [speechSupported, setSpeechSupported] = useState<boolean>(false);
  const [isMockTranscript, setIsMockTranscript] = useState<boolean>(true);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const timerRef = useRef<number | null>(null);
  const onRecognizedRef = useRef(onTranscriptRecognized);
  onRecognizedRef.current = onTranscriptRecognized;

  useEffect(() => {
    setSpeechSupported(isBrowserSpeechRecognitionSupported());
    return () => {
      recognitionRef.current?.abort();
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const simulateVoiceCommand = useCallback((commandText: string) => {
    recognitionRef.current?.abort();
    if (timerRef.current) window.clearTimeout(timerRef.current);

    setErrorMessage(null);
    setIsMockTranscript(true);
    setTranscript(commandText);
    setVoiceState('PROCESSING');

    timerRef.current = window.setTimeout(() => {
      setVoiceState('RECOGNIZED');
      onRecognizedRef.current(commandText, true);
    }, 420);
  }, []);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setVoiceState('IDLE');
  }, []);

  const startListening = useCallback(() => {
    setErrorMessage(null);

    if (!isBrowserSpeechRecognitionSupported()) {
      // Graceful fallback when SpeechRecognition is unavailable: stay in mock-ready listening mode
      setSpeechSupported(false);
      setIsMockTranscript(true);
      setVoiceState('LISTENING');
      setErrorMessage(
        'Live browser speech capture is not supported here. Tap any suggested command above or choose Type instead.',
      );
      return;
    }

    const recognition = createBrowserSpeechRecognition();
    if (!recognition) {
      setVoiceState('ERROR');
      setErrorMessage(
        'Could not initialize microphone capture. Use a suggested command or Type instead.',
      );
      return;
    }

    recognitionRef.current?.abort();
    recognitionRef.current = recognition;
    setIsMockTranscript(false);
    setVoiceState('LISTENING');

    let receivedResult = false;

    recognition.onresult = (event) => {
      const spoken = event.results?.[0]?.[0]?.transcript?.trim() ?? '';
      if (!spoken) {
        setVoiceState('ERROR');
        setErrorMessage(
          'No speech was captured. Try again or tap a suggested command.',
        );
        return;
      }

      receivedResult = true;
      setTranscript(spoken);
      setVoiceState('PROCESSING');

      timerRef.current = window.setTimeout(() => {
        setVoiceState('RECOGNIZED');
        onRecognizedRef.current(spoken, false);
      }, 320);
    };

    recognition.onerror = (event) => {
      setVoiceState('ERROR');
      setErrorMessage(mapSpeechErrorToUserMessage(event.error));
    };

    recognition.onend = () => {
      if (!receivedResult) {
        setVoiceState((current) =>
          current === 'LISTENING' ? 'IDLE' : current,
        );
      }
    };

    try {
      recognition.start();
    } catch {
      setVoiceState('ERROR');
      setErrorMessage(
        'Microphone capture could not start. Check permissions or use Type instead.',
      );
    }
  }, []);

  const resetVoice = useCallback(() => {
    recognitionRef.current?.abort();
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setTranscript('');
    setErrorMessage(null);
    setVoiceState('LISTENING');
  }, []);

  return {
    voiceState,
    transcript,
    errorMessage,
    speechSupported,
    isMockTranscript,
    startListening,
    stopListening,
    simulateVoiceCommand,
    resetVoice,
  };
}

