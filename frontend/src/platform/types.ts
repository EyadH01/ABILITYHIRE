export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface PickFileOptions {
  accept: string;
  fromCamera?: boolean;
}

export interface ShareContent {
  title: string;
  url: string;
  text?: string;
}

export interface SpeakOptions {
  text: string;
  language: string;
  rate?: number;
  onEnd?: () => void;
}

export interface ListenOptions {
  language: string;
  onResult: (transcript: string) => void;
  onEnd: () => void;
  onError: () => void;
}

export interface Platform {
  isNative: boolean;
  geolocation: { getPosition: () => Promise<Coordinates> };
  files: { pick: (options: PickFileOptions) => Promise<File | null> };
  share: (content: ShareContent) => Promise<"shared" | "copied" | "cancelled">;
  openDirections: (destination: Coordinates) => void;
  call: (phoneNumber: string) => void;
  haptics: { tap: () => void };
  push: { isSupported: () => boolean; requestPermission: () => Promise<boolean> };
  secureStorage: {
    get: (key: string) => Promise<string | null>;
    set: (key: string, value: string) => Promise<void>;
    remove: (key: string) => Promise<void>;
  };
  network: { isOnline: () => boolean; subscribe: (onChange: () => void) => () => void };
  speech: {
    canSpeak: () => boolean;
    speak: (options: SpeakOptions) => void;
    stopSpeaking: () => void;
    canListen: () => boolean;
    listen: (options: ListenOptions) => () => void;
  };
}
