// src/data/datasets/index.ts
// Dataset registry and utility functions

import type { Dataset, DatasetDay, DatasetMessage } from '@/lib/types';
import { contentCreatorDataset } from './content-creator';
import { startupFounderDataset } from './startup-founder';
import { studentDataset } from './student';

// Registry of all available datasets
export const datasets: Record<string, Dataset> = {
  'content-creator': contentCreatorDataset,
  'startup-founder': startupFounderDataset,
  'student': studentDataset,
};

// List of all dataset IDs
export const datasetIds = Object.keys(datasets);

/**
 * Get all available datasets with summary info
 */
export function getAllDatasets(): Array<{
  id: string;
  name: string;
  description: string;
  totalDays: number;
  totalMessages: number;
  persona: { name: string; occupation: string };
}> {
  return Object.values(datasets).map((dataset) => ({
    id: dataset.id,
    name: dataset.name,
    description: dataset.description,
    totalDays: dataset.days.length,
    totalMessages: dataset.totalMessages,
    persona: {
      name: dataset.persona.name,
      occupation: dataset.persona.occupation,
    },
  }));
}

/**
 * Get a specific dataset by ID
 */
export function getDatasetById(id: string): Dataset | null {
  return datasets[id] ?? null;
}

/**
 * Get messages for a specific day in a dataset
 */
export function getDatasetDay(datasetId: string, dayNumber: number): DatasetDay | null {
  const dataset = datasets[datasetId];
  if (!dataset) return null;

  return dataset.days.find((day) => day.dayNumber === dayNumber) ?? null;
}

/**
 * Get a flat list of all messages in a dataset
 */
export function getAllDatasetMessages(
  datasetId: string
): Array<DatasetMessage & { dayNumber: number; messageIndex: number }> {
  const dataset = datasets[datasetId];
  if (!dataset) return [];

  const messages: Array<DatasetMessage & { dayNumber: number; messageIndex: number }> = [];

  for (const day of dataset.days) {
    for (let i = 0; i < day.messages.length; i++) {
      messages.push({
        ...day.messages[i],
        dayNumber: day.dayNumber,
        messageIndex: i,
      });
    }
  }

  return messages;
}

/**
 * Get the message at a specific position in the dataset
 */
export function getDatasetMessage(
  datasetId: string,
  dayNumber: number,
  messageIndex: number
): DatasetMessage | null {
  const day = getDatasetDay(datasetId, dayNumber);
  if (!day) return null;

  return day.messages[messageIndex] ?? null;
}

/**
 * Get the next message position in a dataset
 * Returns null if at the end
 */
export function getNextMessagePosition(
  datasetId: string,
  currentDay: number,
  currentIndex: number
): { dayNumber: number; messageIndex: number } | null {
  const dataset = datasets[datasetId];
  if (!dataset) return null;

  const currentDayData = dataset.days.find((d) => d.dayNumber === currentDay);
  if (!currentDayData) return null;

  // Check if there are more messages in the current day
  if (currentIndex + 1 < currentDayData.messages.length) {
    return { dayNumber: currentDay, messageIndex: currentIndex + 1 };
  }

  // Move to next day
  const nextDayIndex = dataset.days.findIndex((d) => d.dayNumber === currentDay) + 1;
  if (nextDayIndex < dataset.days.length) {
    return { dayNumber: dataset.days[nextDayIndex].dayNumber, messageIndex: 0 };
  }

  // End of dataset
  return null;
}

/**
 * Get the previous message position in a dataset
 * Returns null if at the beginning
 */
export function getPreviousMessagePosition(
  datasetId: string,
  currentDay: number,
  currentIndex: number
): { dayNumber: number; messageIndex: number } | null {
  const dataset = datasets[datasetId];
  if (!dataset) return null;

  // Check if there are previous messages in the current day
  if (currentIndex > 0) {
    return { dayNumber: currentDay, messageIndex: currentIndex - 1 };
  }

  // Move to previous day
  const currentDayIndex = dataset.days.findIndex((d) => d.dayNumber === currentDay);
  if (currentDayIndex > 0) {
    const prevDay = dataset.days[currentDayIndex - 1];
    return {
      dayNumber: prevDay.dayNumber,
      messageIndex: prevDay.messages.length - 1,
    };
  }

  // Beginning of dataset
  return null;
}

/**
 * Calculate total progress through dataset
 */
export function calculateDatasetProgress(
  datasetId: string,
  currentDay: number,
  currentIndex: number
): { current: number; total: number; percentage: number } {
  const allMessages = getAllDatasetMessages(datasetId);
  if (allMessages.length === 0) {
    return { current: 0, total: 0, percentage: 0 };
  }

  let current = 0;
  for (const msg of allMessages) {
    if (
      msg.dayNumber < currentDay ||
      (msg.dayNumber === currentDay && msg.messageIndex <= currentIndex)
    ) {
      current++;
    }
  }

  return {
    current,
    total: allMessages.length,
    percentage: Math.round((current / allMessages.length) * 100),
  };
}

// Re-export individual datasets
export { contentCreatorDataset, startupFounderDataset, studentDataset };
