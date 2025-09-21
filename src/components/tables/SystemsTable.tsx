import { ColumnDef } from '@tanstack/react-table';
import { System } from '../../types/system';
import { DataTable, createColumn, createActionColumn } from '../ui/DataTable';
import { Button } from '../ui/Button';
import { PencilIcon, TrashIcon, ClipboardIcon } from '@heroicons/react/24/outline';

interface SystemsTableProps {
  systems: System[];
  onEdit?: (system: System) => void;
  onDelete?: (system: System) => void;
  isLoading?: boolean;
}

export function SystemsTable({ systems, onEdit, onDelete, isLoading }: SystemsTableProps) {
  const handleCopyCoordinates = async (coordinates: string) => {
    try {
      await navigator.clipboard.writeText(coordinates);
      // TODO: Show toast notification
    } catch (error) {
      console.error('Failed to copy coordinates:', error);
    }
  };

  const columns: ColumnDef<System>[] = [
    createColumn('name', 'Name'),
    createColumn('coordinates', 'Coordinates', (value) => (
      <div className="flex items-center space-x-2">
        <code className="font-mono text-sm bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded">
          {value}
        </code>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => handleCopyCoordinates(value)}
          className="p-1 h-6 w-6"
        >
          <ClipboardIcon className="h-3 w-3" />
        </Button>
      </div>
    )),
    createColumn('economyType', 'Economy', (value) => (
      <span className="capitalize">{value.replace('_', ' ')}</span>
    )),
    createColumn('conflictLevel', 'Conflict', (value) => (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${getConflictBadgeClass(value)}`}>
        {value}
      </span>
    )),
    createColumn('galaxy', 'Galaxy'),
    createColumn('createdAt', 'Created', (value) => (
      new Date(value).toLocaleDateString()
    )),
    ...(onEdit || onDelete ? [
      createActionColumn<System>((system) => (
        <div className="flex items-center space-x-2">
          {onEdit && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onEdit(system)}
              disabled={isLoading}
            >
              <PencilIcon className="h-4 w-4" />
            </Button>
          )}
          {onDelete && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onDelete(system)}
              disabled={isLoading}
            >
              <TrashIcon className="h-4 w-4 text-red-500" />
            </Button>
          )}
        </div>
      ))
    ] : [])
  ];

  return (
    <DataTable
      columns={columns}
      data={systems}
      searchPlaceholder="Search systems..."
      className="w-full"
    />
  );
}

function getConflictBadgeClass(conflictLevel: string): string {
  switch (conflictLevel) {
    case 'peaceful':
      return 'bg-green-100 text-green-800 dark:bg-green-700 dark:text-green-300';
    case 'low':
      return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-700 dark:text-yellow-300';
    case 'medium':
      return 'bg-orange-100 text-orange-800 dark:bg-orange-700 dark:text-orange-300';
    case 'high':
      return 'bg-red-100 text-red-800 dark:bg-red-700 dark:text-red-300';
    case 'aggressive':
      return 'bg-red-200 text-red-900 dark:bg-red-600 dark:text-red-100';
    default:
      return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300';
  }
}