'use client';

import { forwardRef, type HTMLAttributes } from 'react';

export interface GraphControlsProps extends HTMLAttributes<HTMLDivElement> {
  onZoomIn?: () => void;
  onZoomOut?: () => void;
  onResetZoom?: () => void;
  onCenter?: () => void;
  showLabels?: boolean;
  onToggleLabels?: () => void;
  showLinkLabels?: boolean;
  onToggleLinkLabels?: () => void;
  disabled?: boolean;
  compact?: boolean;
}

const IconButton = ({
  onClick,
  disabled,
  title,
  children,
  active,
}: {
  onClick?: () => void;
  disabled?: boolean;
  title: string;
  children: React.ReactNode;
  active?: boolean;
}) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    title={title}
    className={`
      p-2 rounded-lg transition-all duration-150
      ${active
        ? 'bg-blue-100 text-blue-600 hover:bg-blue-200'
        : 'bg-white text-gray-600 hover:bg-gray-100 hover:text-gray-900'
      }
      disabled:opacity-50 disabled:cursor-not-allowed
      shadow-sm border border-gray-200
      focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-1
    `}
  >
    {children}
  </button>
);

export const GraphControls = forwardRef<HTMLDivElement, GraphControlsProps>(
  (
    {
      onZoomIn,
      onZoomOut,
      onResetZoom,
      onCenter,
      showLabels,
      onToggleLabels,
      showLinkLabels,
      onToggleLinkLabels,
      disabled = false,
      compact = false,
      className = '',
      ...props
    },
    ref
  ) => {
    return (
      <div
        ref={ref}
        className={`flex ${compact ? 'flex-row gap-1' : 'flex-col gap-2'} ${className}`}
        {...props}
      >
        {/* Zoom controls */}
        <div className={`flex ${compact ? 'flex-row' : 'flex-col'} gap-1`}>
          <IconButton
            onClick={onZoomIn}
            disabled={disabled}
            title="Zoom in"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v12m6-6H6" />
            </svg>
          </IconButton>

          <IconButton
            onClick={onZoomOut}
            disabled={disabled}
            title="Zoom out"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 12H6" />
            </svg>
          </IconButton>

          <IconButton
            onClick={onResetZoom}
            disabled={disabled}
            title="Reset zoom"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </IconButton>
        </div>

        {/* Separator */}
        {!compact && <div className="w-full h-px bg-gray-200" />}

        {/* View controls */}
        <div className={`flex ${compact ? 'flex-row' : 'flex-col'} gap-1`}>
          <IconButton
            onClick={onCenter}
            disabled={disabled}
            title="Center graph"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
            </svg>
          </IconButton>

          {onToggleLabels && (
            <IconButton
              onClick={onToggleLabels}
              disabled={disabled}
              title={showLabels ? 'Hide labels' : 'Show labels'}
              active={showLabels}
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
              </svg>
            </IconButton>
          )}

          {onToggleLinkLabels && (
            <IconButton
              onClick={onToggleLinkLabels}
              disabled={disabled}
              title={showLinkLabels ? 'Hide link labels' : 'Show link labels'}
              active={showLinkLabels}
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
              </svg>
            </IconButton>
          )}
        </div>
      </div>
    );
  }
);

GraphControls.displayName = 'GraphControls';
