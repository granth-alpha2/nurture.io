import { useEffect } from 'react';

export interface SpeechRecognitionModuleType {
  isRecognitionAvailable: () => boolean;
  requestPermissionsAsync: () => Promise<{ granted: boolean }>;
  start: (options: Record<string, unknown>) => void;
  stop: () => void;
  abort: () => void;
}

let nativeModule: any = null;

try {
  // Check if native module is present without throwing
  const { requireOptionalNativeModule } = require('expo');
  const available = requireOptionalNativeModule?.('ExpoSpeechRecognition');
  if (available) {
    const pkg = require('expo-speech-recognition');
    nativeModule = pkg.ExpoSpeechRecognitionModule ?? null;
  }
} catch {
  nativeModule = null;
}

export const isNativeSpeechRecognitionSupported = Boolean(nativeModule);

export const SpeechRecognitionModule: SpeechRecognitionModuleType = {
  isRecognitionAvailable: () => {
    try {
      return Boolean(nativeModule?.isRecognitionAvailable?.());
    } catch {
      return false;
    }
  },
  requestPermissionsAsync: async () => {
    try {
      if (nativeModule?.requestPermissionsAsync) {
        return await nativeModule.requestPermissionsAsync();
      }
    } catch {
      // Ignore
    }
    return { granted: false };
  },
  start: (options) => {
    try {
      nativeModule?.start?.(options);
    } catch {
      // Ignore
    }
  },
  stop: () => {
    try {
      nativeModule?.stop?.();
    } catch {
      // Ignore
    }
  },
  abort: () => {
    try {
      nativeModule?.abort?.();
    } catch {
      // Ignore
    }
  },
};

export function useSpeechRecognitionEvent(eventName: string, listener: (event: any) => void) {
  useEffect(() => {
    // Graceful no-op in Expo Go to protect React hook rules
  }, []);
}
