'use client';

import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { useTheme, type Theme } from '@/hooks/useTheme';

export type ThemeToggleSize = 'sm' | 'md' | 'lg';
export type ThemeToggleVariant = 'button' | 'icon' | 'dropdown';

export interface ThemeToggleProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  size?: ThemeToggleSize;
  variant?: ThemeToggleVariant;
  showLabel?: boolean;
}

const sizeStyles: Record<ThemeToggleSize, { button: string; icon: string }> = {
  sm: { button: 'p-1.5', icon: 'w-4 h-4' },
  md: { button: 'p-2', icon: 'w-5 h-5' },
  lg: { button: 'p-2.5', icon: 'w-6 h-6' },
};

// Sun icon for light mode
function SunIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="12" cy="12" r="5" />
      <line x1="12" y1="1" x2="12" y2="3" />
      <line x1="12" y1="21" x2="12" y2="23" />
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
      <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
      <line x1="1" y1="12" x2="3" y2="12" />
      <line x1="21" y1="12" x2="23" y2="12" />
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
      <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
    </svg>
  );
}

// Moon icon for dark mode
function MoonIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );
}

// Computer icon for system preference
function ComputerIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
      <line x1="8" y1="21" x2="16" y2="21" />
      <line x1="12" y1="17" x2="12" y2="21" />
    </svg>
  );
}

// Simple toggle button that switches between light and dark
export const ThemeToggle = forwardRef<HTMLButtonElement, ThemeToggleProps>(
  ({ size = 'md', variant = 'icon', showLabel = false, className = '', ...props }, ref) => {
    const { resolvedTheme, toggleTheme } = useTheme();
    const isDark = resolvedTheme === 'dark';

    const baseStyles =
      'inline-flex items-center justify-center rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500';

    const colorStyles = isDark
      ? 'bg-gray-700 text-yellow-400 hover:bg-gray-600 dark:bg-gray-700 dark:hover:bg-gray-600'
      : 'bg-gray-100 text-gray-700 hover:bg-gray-200';

    return (
      <button
        ref={ref}
        type="button"
        onClick={toggleTheme}
        className={`${baseStyles} ${colorStyles} ${sizeStyles[size].button} ${className}`}
        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        {...props}
      >
        {isDark ? (
          <SunIcon className={sizeStyles[size].icon} />
        ) : (
          <MoonIcon className={sizeStyles[size].icon} />
        )}
        {showLabel && (
          <span className="ml-2 text-sm font-medium">
            {isDark ? 'Light' : 'Dark'}
          </span>
        )}
      </button>
    );
  }
);

ThemeToggle.displayName = 'ThemeToggle';

// Dropdown selector for light/dark/system
export interface ThemeDropdownProps extends Omit<ButtonHTMLAttributes<HTMLDivElement>, 'children'> {
  size?: ThemeToggleSize;
}

export const ThemeDropdown = forwardRef<HTMLDivElement, ThemeDropdownProps>(
  ({ size = 'md', className = '', ...props }, ref) => {
    const { theme, setTheme, resolvedTheme } = useTheme();

    const options: { value: Theme; label: string; icon: React.ReactNode }[] = [
      { value: 'light', label: 'Light', icon: <SunIcon className={sizeStyles[size].icon} /> },
      { value: 'dark', label: 'Dark', icon: <MoonIcon className={sizeStyles[size].icon} /> },
      { value: 'system', label: 'System', icon: <ComputerIcon className={sizeStyles[size].icon} /> },
    ];

    return (
      <div ref={ref} className={`relative inline-block ${className}`} {...props}>
        <select
          value={theme}
          onChange={(e) => setTheme(e.target.value as Theme)}
          className={`
            appearance-none cursor-pointer
            px-3 py-2 pr-8
            rounded-lg border
            text-sm font-medium
            transition-colors
            focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
            bg-white text-gray-700 border-gray-300 hover:bg-gray-50
            dark:bg-gray-800 dark:text-gray-200 dark:border-gray-600 dark:hover:bg-gray-700
          `}
          aria-label="Select theme"
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
              {theme === 'system' && option.value === 'system'
                ? ` (${resolvedTheme})`
                : ''}
            </option>
          ))}
        </select>
        <div className="absolute inset-y-0 right-0 flex items-center pr-2 pointer-events-none">
          <svg
            className="w-4 h-4 text-gray-500 dark:text-gray-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>
    );
  }
);

ThemeDropdown.displayName = 'ThemeDropdown';
