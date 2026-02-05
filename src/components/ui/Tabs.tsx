'use client';

import { createContext, useContext, useState, forwardRef, type ReactNode } from 'react';

// Context for tabs
interface TabsContextValue {
  activeTab: string;
  setActiveTab: (value: string) => void;
}

const TabsContext = createContext<TabsContextValue | null>(null);

function useTabsContext() {
  const context = useContext(TabsContext);
  if (!context) {
    throw new Error('Tabs components must be used within a Tabs provider');
  }
  return context;
}

// Tabs container
export interface TabsProps {
  defaultValue: string;
  value?: string;
  onValueChange?: (value: string) => void;
  children: ReactNode;
  className?: string;
}

export function Tabs({
  defaultValue,
  value,
  onValueChange,
  children,
  className = '',
}: TabsProps) {
  const [internalValue, setInternalValue] = useState(defaultValue);

  const activeTab = value ?? internalValue;
  const setActiveTab = (newValue: string) => {
    if (!value) {
      setInternalValue(newValue);
    }
    onValueChange?.(newValue);
  };

  return (
    <TabsContext.Provider value={{ activeTab, setActiveTab }}>
      <div className={className}>{children}</div>
    </TabsContext.Provider>
  );
}

// Tab list (container for triggers)
export interface TabListProps {
  children: ReactNode;
  className?: string;
}

export const TabList = forwardRef<HTMLDivElement, TabListProps>(
  ({ children, className = '' }, ref) => (
    <div
      ref={ref}
      role="tablist"
      className={`flex border-b border-gray-200 dark:border-gray-700 ${className}`}
    >
      {children}
    </div>
  )
);

TabList.displayName = 'TabList';

// Tab trigger (the clickable tab button)
export interface TabTriggerProps {
  value: string;
  children: ReactNode;
  disabled?: boolean;
  className?: string;
}

export const TabTrigger = forwardRef<HTMLButtonElement, TabTriggerProps>(
  ({ value, children, disabled = false, className = '' }, ref) => {
    const { activeTab, setActiveTab } = useTabsContext();
    const isActive = activeTab === value;

    return (
      <button
        ref={ref}
        role="tab"
        type="button"
        aria-selected={isActive}
        aria-controls={`tab-panel-${value}`}
        disabled={disabled}
        onClick={() => setActiveTab(value)}
        className={`
          px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px
          focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-inset
          ${isActive
            ? 'text-blue-600 dark:text-blue-400 border-blue-600 dark:border-blue-400'
            : 'text-gray-500 dark:text-gray-400 border-transparent hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
          }
          ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
          ${className}
        `}
      >
        {children}
      </button>
    );
  }
);

TabTrigger.displayName = 'TabTrigger';

// Tab content
export interface TabContentProps {
  value: string;
  children: ReactNode;
  className?: string;
  forceMount?: boolean;
}

export const TabContent = forwardRef<HTMLDivElement, TabContentProps>(
  ({ value, children, className = '', forceMount = false }, ref) => {
    const { activeTab } = useTabsContext();
    const isActive = activeTab === value;

    if (!isActive && !forceMount) {
      return null;
    }

    return (
      <div
        ref={ref}
        role="tabpanel"
        id={`tab-panel-${value}`}
        hidden={!isActive}
        className={`pt-4 focus:outline-none ${className}`}
        tabIndex={0}
      >
        {children}
      </div>
    );
  }
);

TabContent.displayName = 'TabContent';
