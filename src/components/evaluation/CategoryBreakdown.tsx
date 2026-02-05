'use client';

import { forwardRef, useState, type HTMLAttributes } from 'react';
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Badge,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui';
import type { EvaluationMetrics, QuestionCategory, QuestionDifficulty, CategoryMetrics } from '@/lib/types';

export interface CategoryBreakdownProps extends HTMLAttributes<HTMLDivElement> {
  noMemoryMetrics: EvaluationMetrics | null;
  withKGMetrics: EvaluationMetrics | null;
  view?: 'category' | 'difficulty' | 'both';
}

type SortDirection = 'asc' | 'desc' | null;
type SortColumn = 'name' | 'noMemory' | 'withKG' | 'diff' | 'total';

const CATEGORY_LABELS: Record<QuestionCategory, string> = {
  personal: 'Personal',
  relationships: 'Relationships',
  projects: 'Projects',
  preferences: 'Preferences',
  context: 'Context',
  complex: 'Complex',
  temporal: 'Temporal',
  technical: 'Technical',
};

const DIFFICULTY_LABELS: Record<QuestionDifficulty, string> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
};

const DIFFICULTY_COLORS: Record<QuestionDifficulty, string> = {
  easy: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
  medium: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
  hard: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
};

interface RowData {
  id: string;
  name: string;
  noMemoryAccuracy: number;
  withKGAccuracy: number;
  noMemoryTotal: number;
  withKGTotal: number;
  diff: number;
  isDifficulty?: boolean;
}

const EmptyState = () => (
  <div className="text-center py-8 text-gray-500 dark:text-gray-400">
    <p className="text-sm">No breakdown data available</p>
  </div>
);

const BreakdownTable = ({
  data,
  title,
  showDifficulty,
}: {
  data: RowData[];
  title: string;
  showDifficulty?: boolean;
}) => {
  const [sortColumn, setSortColumn] = useState<SortColumn>('name');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

  const handleSort = (column: SortColumn) => {
    if (sortColumn === column) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : sortDirection === 'desc' ? null : 'asc');
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
  };

  const sortedData = [...data].sort((a, b) => {
    if (!sortDirection) return 0;

    let aVal: number | string;
    let bVal: number | string;

    switch (sortColumn) {
      case 'name':
        aVal = a.name;
        bVal = b.name;
        break;
      case 'noMemory':
        aVal = a.noMemoryAccuracy;
        bVal = b.noMemoryAccuracy;
        break;
      case 'withKG':
        aVal = a.withKGAccuracy;
        bVal = b.withKGAccuracy;
        break;
      case 'diff':
        aVal = a.diff;
        bVal = b.diff;
        break;
      case 'total':
        aVal = a.noMemoryTotal;
        bVal = b.noMemoryTotal;
        break;
      default:
        return 0;
    }

    if (typeof aVal === 'string' && typeof bVal === 'string') {
      return sortDirection === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
    }

    return sortDirection === 'asc' ? (aVal as number) - (bVal as number) : (bVal as number) - (aVal as number);
  });

  return (
    <Card padding="none">
      <CardHeader className="px-4 pt-4">
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="px-0 pb-0">
        <Table striped hoverable>
          <TableHeader>
            <TableRow>
              <TableHead
                sortable
                sortDirection={sortColumn === 'name' ? sortDirection : null}
                onSort={() => handleSort('name')}
              >
                {showDifficulty ? 'Difficulty' : 'Category'}
              </TableHead>
              <TableHead
                sortable
                sortDirection={sortColumn === 'noMemory' ? sortDirection : null}
                onSort={() => handleSort('noMemory')}
                className="text-right"
              >
                No Memory
              </TableHead>
              <TableHead
                sortable
                sortDirection={sortColumn === 'withKG' ? sortDirection : null}
                onSort={() => handleSort('withKG')}
                className="text-right"
              >
                With KG
              </TableHead>
              <TableHead
                sortable
                sortDirection={sortColumn === 'diff' ? sortDirection : null}
                onSort={() => handleSort('diff')}
                className="text-right"
              >
                Difference
              </TableHead>
              <TableHead
                sortable
                sortDirection={sortColumn === 'total' ? sortDirection : null}
                onSort={() => handleSort('total')}
                className="text-right"
              >
                Questions
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedData.map((row) => (
              <TableRow key={row.id}>
                <TableCell>
                  {showDifficulty ? (
                    <span
                      className={`px-2 py-1 rounded text-xs font-medium ${DIFFICULTY_COLORS[row.id as QuestionDifficulty] || ''}`}
                    >
                      {row.name}
                    </span>
                  ) : (
                    <span className="font-medium">{row.name}</span>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <span className="text-red-600 font-medium">{(row.noMemoryAccuracy * 100).toFixed(1)}%</span>
                  <span className="text-gray-400 text-xs ml-1">
                    ({row.noMemoryTotal > 0 ? Math.round(row.noMemoryAccuracy * row.noMemoryTotal) : 0}/
                    {row.noMemoryTotal})
                  </span>
                </TableCell>
                <TableCell className="text-right">
                  <span className="text-green-600 font-medium">{(row.withKGAccuracy * 100).toFixed(1)}%</span>
                  <span className="text-gray-400 text-xs ml-1">
                    ({row.withKGTotal > 0 ? Math.round(row.withKGAccuracy * row.withKGTotal) : 0}/{row.withKGTotal})
                  </span>
                </TableCell>
                <TableCell className="text-right">
                  <Badge
                    variant={row.diff > 0 ? 'success' : row.diff < 0 ? 'error' : 'default'}
                    size="sm"
                  >
                    {row.diff > 0 ? '+' : ''}
                    {(row.diff * 100).toFixed(1)}%
                  </Badge>
                </TableCell>
                <TableCell className="text-right text-gray-500">{row.noMemoryTotal}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};

export const CategoryBreakdown = forwardRef<HTMLDivElement, CategoryBreakdownProps>(
  ({ noMemoryMetrics, withKGMetrics, view = 'both', className = '', ...props }, ref) => {
    const hasData = noMemoryMetrics && withKGMetrics;

    if (!hasData) {
      return (
        <Card ref={ref} className={className} {...props}>
          <EmptyState />
        </Card>
      );
    }

    // Build category data
    const categoryData: RowData[] = Object.entries(CATEGORY_LABELS)
      .map(([key, name]) => {
        const category = key as QuestionCategory;
        const noMem = noMemoryMetrics.byCategory[category] as CategoryMetrics | undefined;
        const withKg = withKGMetrics.byCategory[category] as CategoryMetrics | undefined;

        return {
          id: key,
          name,
          noMemoryAccuracy: noMem?.accuracy ?? 0,
          withKGAccuracy: withKg?.accuracy ?? 0,
          noMemoryTotal: noMem?.total ?? 0,
          withKGTotal: withKg?.total ?? 0,
          diff: (withKg?.accuracy ?? 0) - (noMem?.accuracy ?? 0),
        };
      })
      .filter((row) => row.noMemoryTotal > 0 || row.withKGTotal > 0);

    // Build difficulty data
    const difficultyData: RowData[] = Object.entries(DIFFICULTY_LABELS).map(([key, name]) => {
      const difficulty = key as QuestionDifficulty;
      const noMem = noMemoryMetrics.byDifficulty[difficulty] as CategoryMetrics | undefined;
      const withKg = withKGMetrics.byDifficulty[difficulty] as CategoryMetrics | undefined;

      return {
        id: key,
        name,
        noMemoryAccuracy: noMem?.accuracy ?? 0,
        withKGAccuracy: withKg?.accuracy ?? 0,
        noMemoryTotal: noMem?.total ?? 0,
        withKGTotal: withKg?.total ?? 0,
        diff: (withKg?.accuracy ?? 0) - (noMem?.accuracy ?? 0),
        isDifficulty: true,
      };
    });

    return (
      <div ref={ref} className={`space-y-4 ${className}`} {...props}>
        {(view === 'category' || view === 'both') && categoryData.length > 0 && (
          <BreakdownTable data={categoryData} title="By Question Category" />
        )}
        {(view === 'difficulty' || view === 'both') && (
          <BreakdownTable data={difficultyData} title="By Difficulty Level" showDifficulty />
        )}
      </div>
    );
  }
);

CategoryBreakdown.displayName = 'CategoryBreakdown';
