'use client';

import { ThemeProvider } from '@/hooks/useTheme';
import { RecordingModeProvider } from '@/hooks/useRecordingMode';

interface ProvidersProps {
  children: React.ReactNode;
}

export function Providers({ children }: ProvidersProps) {
  return (
    <ThemeProvider defaultTheme="system">
      <RecordingModeProvider>
        {children}
      </RecordingModeProvider>
    </ThemeProvider>
  );
}
