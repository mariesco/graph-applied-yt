'use client';

import { forwardRef, useState, useRef, type HTMLAttributes } from 'react';
import { Button, Badge, Dialog } from '@/components/ui';

export interface DatasetUploadProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onSelect'> {
  onUploadComplete?: (dataset: UploadedDataset) => void;
  onUploadError?: (error: string) => void;
  disabled?: boolean;
  showInstructions?: boolean;
}

export interface UploadedDataset {
  id: string;
  name: string;
  description: string;
  totalDays: number;
  totalMessages: number;
  persona: {
    name: string;
    occupation: string;
  };
}

interface UploadState {
  status: 'idle' | 'reading' | 'validating' | 'uploading' | 'success' | 'error';
  fileName?: string;
  error?: string;
  dataset?: UploadedDataset;
}

export const DatasetUpload = forwardRef<HTMLDivElement, DatasetUploadProps>(
  ({ onUploadComplete, onUploadError, disabled = false, showInstructions = true, className = '', ...props }, ref) => {
    const [uploadState, setUploadState] = useState<UploadState>({ status: 'idle' });
    const [showDialog, setShowDialog] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;

      // Reset file input for potential re-upload
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }

      // Validate file type
      if (!file.name.endsWith('.json')) {
        const error = 'Please select a JSON file';
        setUploadState({ status: 'error', fileName: file.name, error });
        onUploadError?.(error);
        return;
      }

      // Validate file size (max 1MB)
      if (file.size > 1024 * 1024) {
        const error = 'File size must be less than 1MB';
        setUploadState({ status: 'error', fileName: file.name, error });
        onUploadError?.(error);
        return;
      }

      setUploadState({ status: 'reading', fileName: file.name });

      try {
        // Read file content
        const content = await readFileAsText(file);

        setUploadState({ status: 'validating', fileName: file.name });

        // Parse JSON
        let parsed: unknown;
        try {
          parsed = JSON.parse(content);
        } catch {
          throw new Error('Invalid JSON format');
        }

        setUploadState({ status: 'uploading', fileName: file.name });

        // Upload to server
        const response = await fetch('/api/dataset/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(parsed),
        });

        const result = await response.json();

        if (!result.success) {
          throw new Error(result.error || 'Upload failed');
        }

        const uploadedDataset: UploadedDataset = {
          id: result.data.dataset.id,
          name: result.data.dataset.name,
          description: result.data.dataset.description,
          totalDays: result.data.dataset.days.length,
          totalMessages: result.data.dataset.totalMessages,
          persona: {
            name: result.data.dataset.persona.name,
            occupation: result.data.dataset.persona.occupation,
          },
        };

        setUploadState({ status: 'success', fileName: file.name, dataset: uploadedDataset });
        onUploadComplete?.(uploadedDataset);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Upload failed';
        setUploadState({ status: 'error', fileName: file.name, error: errorMessage });
        onUploadError?.(errorMessage);
      }
    };

    const handleOpenDialog = () => {
      setShowDialog(true);
    };

    const handleCloseDialog = () => {
      setShowDialog(false);
      // Reset state after dialog closes if there was an error or success
      if (uploadState.status === 'error' || uploadState.status === 'success') {
        setUploadState({ status: 'idle' });
      }
    };

    const handleBrowseClick = () => {
      fileInputRef.current?.click();
    };

    const handleReset = () => {
      setUploadState({ status: 'idle' });
    };

    const isProcessing = ['reading', 'validating', 'uploading'].includes(uploadState.status);

    return (
      <div ref={ref} className={className} {...props}>
        <Button variant="outline" size="sm" onClick={handleOpenDialog} disabled={disabled}>
          <UploadIcon className="h-4 w-4 mr-2" />
          Upload Dataset
        </Button>

        <Dialog isOpen={showDialog} onClose={handleCloseDialog} title="Upload Custom Dataset" size="md">
          <div className="space-y-4">
            {/* Instructions */}
            {showInstructions && (
              <div className="rounded-lg bg-blue-50 p-4 text-sm text-blue-800 dark:bg-blue-900/30 dark:text-blue-200">
                <p className="font-medium mb-2">Dataset JSON Format:</p>
                <pre className="text-xs overflow-x-auto bg-blue-100 dark:bg-blue-900/50 p-2 rounded">
                  {JSON.stringify(
                    {
                      id: 'my-dataset',
                      name: 'My Custom Dataset',
                      description: 'Description here',
                      persona: {
                        name: 'User Name',
                        occupation: 'Occupation',
                        context: 'Background context',
                      },
                      days: [
                        {
                          dayNumber: 1,
                          dayLabel: 'Day 1',
                          messages: [{ role: 'user', content: 'Message text' }],
                        },
                      ],
                    },
                    null,
                    2
                  )}
                </pre>
              </div>
            )}

            {/* File Input (hidden) */}
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleFileSelect}
              className="hidden"
              disabled={isProcessing || disabled}
            />

            {/* Upload Area */}
            <div
              className={`
                border-2 border-dashed rounded-lg p-6 text-center transition-colors
                ${
                  isProcessing
                    ? 'border-blue-300 bg-blue-50 dark:border-blue-700 dark:bg-blue-900/20'
                    : 'border-gray-300 hover:border-gray-400 dark:border-gray-600 dark:hover:border-gray-500'
                }
                ${disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}
              `}
              onClick={!isProcessing && !disabled ? handleBrowseClick : undefined}
            >
              {uploadState.status === 'idle' && (
                <>
                  <UploadIcon className="h-10 w-10 mx-auto text-gray-400 mb-3" />
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Click to select a JSON file or drag and drop
                  </p>
                  <p className="text-xs text-gray-500 mt-1">Maximum file size: 1MB</p>
                </>
              )}

              {uploadState.status === 'reading' && (
                <>
                  <LoadingSpinner className="h-10 w-10 mx-auto text-blue-500 mb-3" />
                  <p className="text-sm text-blue-600">Reading file...</p>
                  <p className="text-xs text-gray-500">{uploadState.fileName}</p>
                </>
              )}

              {uploadState.status === 'validating' && (
                <>
                  <LoadingSpinner className="h-10 w-10 mx-auto text-blue-500 mb-3" />
                  <p className="text-sm text-blue-600">Validating dataset...</p>
                  <p className="text-xs text-gray-500">{uploadState.fileName}</p>
                </>
              )}

              {uploadState.status === 'uploading' && (
                <>
                  <LoadingSpinner className="h-10 w-10 mx-auto text-blue-500 mb-3" />
                  <p className="text-sm text-blue-600">Uploading dataset...</p>
                  <p className="text-xs text-gray-500">{uploadState.fileName}</p>
                </>
              )}

              {uploadState.status === 'success' && uploadState.dataset && (
                <>
                  <CheckIcon className="h-10 w-10 mx-auto text-green-500 mb-3" />
                  <p className="text-sm text-green-600 font-medium">Upload successful!</p>
                  <div className="mt-2 flex flex-wrap justify-center gap-2">
                    <Badge variant="success" size="sm">
                      {uploadState.dataset.name}
                    </Badge>
                    <Badge variant="info" size="sm">
                      {uploadState.dataset.totalDays} days
                    </Badge>
                    <Badge variant="default" size="sm">
                      {uploadState.dataset.totalMessages} messages
                    </Badge>
                  </div>
                </>
              )}

              {uploadState.status === 'error' && (
                <>
                  <ErrorIcon className="h-10 w-10 mx-auto text-red-500 mb-3" />
                  <p className="text-sm text-red-600 font-medium">Upload failed</p>
                  <p className="text-xs text-red-500 mt-1">{uploadState.error}</p>
                  {uploadState.fileName && <p className="text-xs text-gray-500 mt-1">{uploadState.fileName}</p>}
                </>
              )}
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-2">
              {(uploadState.status === 'error' || uploadState.status === 'success') && (
                <Button variant="outline" size="sm" onClick={handleReset}>
                  Upload Another
                </Button>
              )}
              <Button variant="ghost" size="sm" onClick={handleCloseDialog}>
                {uploadState.status === 'success' ? 'Done' : 'Cancel'}
              </Button>
            </div>
          </div>
        </Dialog>
      </div>
    );
  }
);

DatasetUpload.displayName = 'DatasetUpload';

// Helper function to read file as text
function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsText(file);
  });
}

// Icons
function UploadIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"
      />
    </svg>
  );
}

function LoadingSpinner({ className }: { className?: string }) {
  return (
    <svg className={`animate-spin ${className}`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>
  );
}

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

function ErrorIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
      />
    </svg>
  );
}
