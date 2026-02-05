'use client';

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from 'react';

export interface RecordingModeSettings {
  /** Larger fonts (1.25x scale) */
  largerFonts: boolean;
  /** Higher contrast colors */
  highContrast: boolean;
  /** Hide non-essential UI elements */
  hideNonEssential: boolean;
  /** Disable hover effects */
  disableHoverEffects: boolean;
  /** Clean UI mode (combines all optimizations) */
  cleanMode: boolean;
}

const DEFAULT_SETTINGS: RecordingModeSettings = {
  largerFonts: true,
  highContrast: true,
  hideNonEssential: true,
  disableHoverEffects: true,
  cleanMode: true,
};

interface RecordingModeContextValue {
  isRecording: boolean;
  settings: RecordingModeSettings;
  setIsRecording: (recording: boolean) => void;
  toggleRecording: () => void;
  updateSettings: (settings: Partial<RecordingModeSettings>) => void;
  resetSettings: () => void;
}

const RecordingModeContext = createContext<RecordingModeContextValue | undefined>(undefined);

const STORAGE_KEY = 'recording-mode-settings';

function getStoredSettings(): Partial<RecordingModeSettings> | null {
  if (typeof window === 'undefined') return null;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch {
    // Invalid JSON, ignore
  }
  return null;
}

function applyRecordingMode(isRecording: boolean, settings: RecordingModeSettings) {
  const root = document.documentElement;

  // Toggle the recording-mode class on the root element
  if (isRecording) {
    root.classList.add('recording-mode');
    root.dataset.recordingMode = 'true';

    // Apply individual setting classes
    if (settings.largerFonts) {
      root.classList.add('recording-larger-fonts');
    } else {
      root.classList.remove('recording-larger-fonts');
    }

    if (settings.highContrast) {
      root.classList.add('recording-high-contrast');
    } else {
      root.classList.remove('recording-high-contrast');
    }

    if (settings.hideNonEssential) {
      root.classList.add('recording-hide-nonessential');
    } else {
      root.classList.remove('recording-hide-nonessential');
    }

    if (settings.disableHoverEffects) {
      root.classList.add('recording-no-hover');
    } else {
      root.classList.remove('recording-no-hover');
    }

    if (settings.cleanMode) {
      root.classList.add('recording-clean');
    } else {
      root.classList.remove('recording-clean');
    }
  } else {
    root.classList.remove(
      'recording-mode',
      'recording-larger-fonts',
      'recording-high-contrast',
      'recording-hide-nonessential',
      'recording-no-hover',
      'recording-clean'
    );
    delete root.dataset.recordingMode;
  }
}

export interface RecordingModeProviderProps {
  children: ReactNode;
  defaultSettings?: Partial<RecordingModeSettings>;
}

export function RecordingModeProvider({
  children,
  defaultSettings = {},
}: RecordingModeProviderProps) {
  const [isRecording, setIsRecordingState] = useState(false);
  const [settings, setSettings] = useState<RecordingModeSettings>({
    ...DEFAULT_SETTINGS,
    ...defaultSettings,
  });
  const [mounted, setMounted] = useState(false);

  // Set recording state
  const setIsRecording = useCallback((recording: boolean) => {
    setIsRecordingState(recording);
    applyRecordingMode(recording, settings);
  }, [settings]);

  // Toggle recording mode
  const toggleRecording = useCallback(() => {
    setIsRecording(!isRecording);
  }, [isRecording, setIsRecording]);

  // Update settings
  const updateSettings = useCallback((newSettings: Partial<RecordingModeSettings>) => {
    setSettings(prev => {
      const updated = { ...prev, ...newSettings };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      if (isRecording) {
        applyRecordingMode(true, updated);
      }
      return updated;
    });
  }, [isRecording]);

  // Reset settings to defaults
  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    localStorage.removeItem(STORAGE_KEY);
    if (isRecording) {
      applyRecordingMode(true, DEFAULT_SETTINGS);
    }
  }, [isRecording]);

  // Initialize settings from localStorage on mount
  useEffect(() => {
    const stored = getStoredSettings();
    if (stored) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Intentional hydration pattern
      setSettings(prev => ({ ...prev, ...stored }));
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Intentional hydration pattern
    setMounted(true);
  }, []);

  // Prevent flash
  if (!mounted) {
    return null;
  }

  return (
    <RecordingModeContext.Provider
      value={{
        isRecording,
        settings,
        setIsRecording,
        toggleRecording,
        updateSettings,
        resetSettings,
      }}
    >
      {children}
    </RecordingModeContext.Provider>
  );
}

export function useRecordingMode(): RecordingModeContextValue {
  const context = useContext(RecordingModeContext);
  if (context === undefined) {
    throw new Error('useRecordingMode must be used within a RecordingModeProvider');
  }
  return context;
}

// Hook for components that only need to know if recording
export function useIsRecording(): boolean {
  const { isRecording } = useRecordingMode();
  return isRecording;
}

// Hook for components that only need settings
export function useRecordingSettings(): RecordingModeSettings {
  const { settings } = useRecordingMode();
  return settings;
}

// Hook for toggling recording mode
export function useRecordingToggle(): () => void {
  const { toggleRecording } = useRecordingMode();
  return toggleRecording;
}

// CSS class helpers for conditional styling
export function getRecordingModeClasses(
  isRecording: boolean,
  settings: RecordingModeSettings
): string {
  if (!isRecording) return '';

  const classes: string[] = [];

  if (settings.largerFonts) {
    classes.push('text-scale-125');
  }

  if (settings.highContrast) {
    classes.push('recording-high-contrast');
  }

  if (settings.hideNonEssential) {
    classes.push('recording-hide-nonessential');
  }

  if (settings.disableHoverEffects) {
    classes.push('recording-no-hover');
  }

  return classes.join(' ');
}
