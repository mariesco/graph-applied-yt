'use client';

import { useEffect, useCallback, useRef } from 'react';
import type { SimulationStatus } from '@/lib/types';

// ==================== Types ====================

export interface KeyboardShortcut {
  /** The key or key combination (e.g., 'Space', 'ArrowRight', 'r', 'Ctrl+s') */
  key: string;
  /** Description for accessibility and help display */
  description: string;
  /** Handler function when shortcut is triggered */
  handler: () => void;
  /** Whether the shortcut is currently enabled */
  enabled?: boolean;
  /** Prevent default browser behavior */
  preventDefault?: boolean;
  /** Stop event propagation */
  stopPropagation?: boolean;
}

export interface UseKeyboardShortcutsOptions {
  /** Enable/disable all shortcuts globally */
  enabled?: boolean;
  /** Disable shortcuts when input elements are focused */
  disableInInputs?: boolean;
  /** Custom shortcuts to add */
  shortcuts?: KeyboardShortcut[];
  /** Callback when any shortcut is triggered */
  onShortcutTriggered?: (key: string) => void;
}

export interface SimulationControls {
  /** Play/resume the simulation */
  play: () => void;
  /** Pause the simulation */
  pause: () => void;
  /** Step forward one message */
  stepForward: () => void | Promise<void>;
  /** Step backward one message */
  stepBackward: () => void;
  /** Reset simulation to beginning */
  reset: () => void | Promise<void>;
  /** Skip to next day */
  skipDay?: () => void;
  /** Toggle fullscreen (if provided) */
  toggleFullscreen?: () => void;
  /** Toggle dark mode (if provided) */
  toggleDarkMode?: () => void;
}

export interface UseKeyboardShortcutsReturn {
  /** Current list of registered shortcuts */
  shortcuts: KeyboardShortcut[];
  /** Whether shortcuts are currently enabled */
  isEnabled: boolean;
  /** Enable all shortcuts */
  enable: () => void;
  /** Disable all shortcuts */
  disable: () => void;
  /** Toggle shortcuts on/off */
  toggle: () => void;
  /** Add a custom shortcut at runtime */
  addShortcut: (shortcut: KeyboardShortcut) => void;
  /** Remove a shortcut by key */
  removeShortcut: (key: string) => void;
}

// ==================== Constants ====================

/** Input element types where shortcuts should be disabled */
const INPUT_ELEMENTS = ['INPUT', 'TEXTAREA', 'SELECT'];

/** Key name mappings for display */
const KEY_DISPLAY_NAMES: Record<string, string> = {
  ' ': 'Space',
  ArrowLeft: '←',
  ArrowRight: '→',
  ArrowUp: '↑',
  ArrowDown: '↓',
  Escape: 'Esc',
};

// ==================== Helper Functions ====================

/**
 * Normalizes a key event to a string representation
 * Handles modifier keys (Ctrl, Alt, Shift, Meta)
 */
function normalizeKeyEvent(event: KeyboardEvent): string {
  const parts: string[] = [];

  if (event.ctrlKey) parts.push('Ctrl');
  if (event.altKey) parts.push('Alt');
  if (event.shiftKey) parts.push('Shift');
  if (event.metaKey) parts.push('Meta');

  // Normalize the key
  let key = event.key;

  // Handle space bar
  if (key === ' ') key = 'Space';

  // Capitalize single letter keys for consistency
  if (key.length === 1) key = key.toLowerCase();

  parts.push(key);

  return parts.join('+');
}

/**
 * Normalizes a shortcut key definition to match event normalization
 */
function normalizeShortcutKey(key: string): string {
  // Split by + and rejoin with proper formatting
  const parts = key.split('+').map((part) => {
    const trimmed = part.trim();
    // Normalize modifier names
    if (trimmed.toLowerCase() === 'ctrl') return 'Ctrl';
    if (trimmed.toLowerCase() === 'alt') return 'Alt';
    if (trimmed.toLowerCase() === 'shift') return 'Shift';
    if (trimmed.toLowerCase() === 'meta' || trimmed.toLowerCase() === 'cmd') return 'Meta';
    // Handle space
    if (trimmed.toLowerCase() === 'space') return 'Space';
    // Single letters are lowercase
    if (trimmed.length === 1) return trimmed.toLowerCase();
    // Arrow keys and others keep their capitalization
    return trimmed;
  });

  return parts.join('+');
}

/**
 * Gets display name for a key
 */
export function getKeyDisplayName(key: string): string {
  const normalized = normalizeShortcutKey(key);
  const parts = normalized.split('+');

  return parts
    .map((part) => KEY_DISPLAY_NAMES[part] || part.charAt(0).toUpperCase() + part.slice(1))
    .join(' + ');
}

// ==================== Hook ====================

/**
 * useKeyboardShortcuts - Hook for managing keyboard shortcuts
 *
 * Provides default shortcuts for simulation control:
 * - Space: Play/Pause
 * - ArrowRight/ArrowLeft: Step forward/backward
 * - R: Reset simulation
 * - D: Toggle dark mode (optional)
 * - F: Toggle fullscreen (optional)
 *
 * @example
 * ```tsx
 * const { shortcuts, isEnabled } = useKeyboardShortcuts({
 *   enabled: true,
 *   disableInInputs: true,
 *   shortcuts: [
 *     { key: 'Space', description: 'Play/Pause', handler: togglePlay },
 *     { key: 'r', description: 'Reset', handler: reset },
 *   ],
 * });
 * ```
 */
export function useKeyboardShortcuts(
  options: UseKeyboardShortcutsOptions = {}
): UseKeyboardShortcutsReturn {
  const {
    enabled: initialEnabled = true,
    disableInInputs = true,
    shortcuts: customShortcuts = [],
    onShortcutTriggered,
  } = options;

  // Refs for mutable state that shouldn't cause re-renders
  const enabledRef = useRef(initialEnabled);
  const shortcutsRef = useRef<KeyboardShortcut[]>(customShortcuts);

  // ==================== Actions ====================

  const enable = useCallback(() => {
    enabledRef.current = true;
  }, []);

  const disable = useCallback(() => {
    enabledRef.current = false;
  }, []);

  const toggle = useCallback(() => {
    enabledRef.current = !enabledRef.current;
  }, []);

  const addShortcut = useCallback((shortcut: KeyboardShortcut) => {
    const normalizedKey = normalizeShortcutKey(shortcut.key);
    // Remove existing shortcut with same key if any
    shortcutsRef.current = shortcutsRef.current.filter(
      (s) => normalizeShortcutKey(s.key) !== normalizedKey
    );
    // Add new shortcut
    shortcutsRef.current.push({ ...shortcut, key: normalizedKey });
  }, []);

  const removeShortcut = useCallback((key: string) => {
    const normalizedKey = normalizeShortcutKey(key);
    shortcutsRef.current = shortcutsRef.current.filter(
      (s) => normalizeShortcutKey(s.key) !== normalizedKey
    );
  }, []);

  // ==================== Keyboard Event Handler ====================

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      // Check if globally enabled
      if (!enabledRef.current) return;

      // Check if we're in an input element
      if (disableInInputs) {
        const target = event.target as HTMLElement;
        if (
          INPUT_ELEMENTS.includes(target.tagName) ||
          target.isContentEditable
        ) {
          return;
        }
      }

      // Normalize the event key
      const normalizedEventKey = normalizeKeyEvent(event);

      // Find matching shortcut
      const matchingShortcut = shortcutsRef.current.find((shortcut) => {
        if (shortcut.enabled === false) return false;
        const normalizedShortcutKey = normalizeShortcutKey(shortcut.key);
        return normalizedShortcutKey === normalizedEventKey;
      });

      if (matchingShortcut) {
        // Prevent default if specified
        if (matchingShortcut.preventDefault !== false) {
          event.preventDefault();
        }

        // Stop propagation if specified
        if (matchingShortcut.stopPropagation) {
          event.stopPropagation();
        }

        // Execute handler
        matchingShortcut.handler();

        // Trigger callback
        onShortcutTriggered?.(matchingShortcut.key);
      }
    },
    [disableInInputs, onShortcutTriggered]
  );

  // ==================== Effects ====================

  // Update refs when props change
  useEffect(() => {
    enabledRef.current = initialEnabled;
  }, [initialEnabled]);

  useEffect(() => {
    shortcutsRef.current = customShortcuts;
  }, [customShortcuts]);

  // Attach keyboard listener
  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleKeyDown]);

  // ==================== Return ====================

  /* eslint-disable react-hooks/refs -- Refs are intentionally accessed to avoid re-renders */
  return {
    shortcuts: shortcutsRef.current,
    isEnabled: enabledRef.current,
    enable,
    disable,
    toggle,
    addShortcut,
    removeShortcut,
  };
  /* eslint-enable react-hooks/refs */
}

// ==================== Convenience Hook ====================

/**
 * useSimulationKeyboardShortcuts - Specialized hook for simulation controls
 *
 * Pre-configures common shortcuts:
 * - Space: Play/Pause
 * - ArrowRight: Step forward
 * - ArrowLeft: Step backward
 * - R: Reset
 * - D: Skip day
 * - F: Toggle fullscreen (optional)
 *
 * @example
 * ```tsx
 * const { shortcuts } = useSimulationKeyboardShortcuts({
 *   status: 'playing',
 *   onPlay: play,
 *   onPause: pause,
 *   onStepForward: stepForward,
 *   onStepBackward: stepBackward,
 *   onReset: reset,
 * });
 * ```
 */
export interface UseSimulationKeyboardShortcutsOptions {
  /** Current simulation status */
  status: SimulationStatus;
  /** Play handler */
  onPlay: () => void;
  /** Pause handler */
  onPause: () => void;
  /** Step forward handler */
  onStepForward: () => void | Promise<void>;
  /** Step backward handler */
  onStepBackward: () => void;
  /** Reset handler */
  onReset: () => void | Promise<void>;
  /** Skip to next day handler (optional) */
  onSkipDay?: () => void;
  /** Toggle fullscreen handler (optional) */
  onToggleFullscreen?: () => void;
  /** Toggle dark mode handler (optional) */
  onToggleDarkMode?: () => void;
  /** Enable/disable all shortcuts */
  enabled?: boolean;
  /** Additional custom shortcuts */
  additionalShortcuts?: KeyboardShortcut[];
  /** Callback when any shortcut is triggered */
  onShortcutTriggered?: (key: string) => void;
}

export function useSimulationKeyboardShortcuts(
  options: UseSimulationKeyboardShortcutsOptions
): UseKeyboardShortcutsReturn {
  const {
    status,
    onPlay,
    onPause,
    onStepForward,
    onStepBackward,
    onReset,
    onSkipDay,
    onToggleFullscreen,
    onToggleDarkMode,
    enabled = true,
    additionalShortcuts = [],
    onShortcutTriggered,
  } = options;

  // Create toggle play/pause function
  const togglePlayPause = useCallback(() => {
    if (status === 'playing') {
      onPause();
    } else if (status === 'idle' || status === 'paused') {
      onPlay();
    }
    // Do nothing if completed - user must reset first
  }, [status, onPlay, onPause]);

  // Build shortcuts array
  const shortcuts: KeyboardShortcut[] = [
    {
      key: 'Space',
      description: 'Play/Pause simulation',
      handler: togglePlayPause,
      enabled: status !== 'completed',
    },
    {
      key: 'ArrowRight',
      description: 'Step forward one message',
      handler: () => onStepForward(),
      enabled: status !== 'completed',
    },
    {
      key: 'ArrowLeft',
      description: 'Step backward one message',
      handler: onStepBackward,
    },
    {
      key: 'r',
      description: 'Reset simulation',
      handler: () => onReset(),
    },
  ];

  // Add optional shortcuts
  if (onSkipDay) {
    shortcuts.push({
      key: 'd',
      description: 'Skip to next day',
      handler: onSkipDay,
      enabled: status !== 'completed',
    });
  }

  if (onToggleFullscreen) {
    shortcuts.push({
      key: 'f',
      description: 'Toggle fullscreen',
      handler: onToggleFullscreen,
    });
  }

  if (onToggleDarkMode) {
    shortcuts.push({
      key: 't',
      description: 'Toggle dark mode',
      handler: onToggleDarkMode,
    });
  }

  // Add any additional custom shortcuts
  shortcuts.push(...additionalShortcuts);

  return useKeyboardShortcuts({
    enabled,
    disableInInputs: true,
    shortcuts,
    onShortcutTriggered,
  });
}

export default useKeyboardShortcuts;
