import { ColumnDef } from '@tanstack/react-table'
import { System } from '../../types/system'
import { DataTable, createColumn, createActionColumn } from '../ui/DataTable'
import { Button } from '../ui/Button'
import {
  PencilIcon,
  TrashIcon,
  ClipboardIcon,
} from '@heroicons/react/24/outline'

interface SystemsTableProps {
  systems: System[]
  onEdit?: (_system: System) => void
  onDelete?: (_system: System) => void
  isLoading?: boolean
}

export function SystemsTable({
  systems,
  onEdit,
  onDelete,
  isLoading,
}: SystemsTableProps) {
  const handleCopyCoordinates = async (coordinates: string) => {
    try {
      await navigator.clipboard.writeText(coordinates)
      // TODO: Show toast notification
    } catch (_error) {
      // TODO: Show error toast notification
    }
  }

  const columns: ColumnDef<System>[] = [
    createColumn('name', 'Name'),
    createColumn('coordinates', 'Coordinates', value => {
      const coordText = (() => {
        if (!value) return 'Unknown'
        if (typeof value === 'string') return value
        if (value.signalBooster) return value.signalBooster
        if (value.portal) return value.portal
        if (value.galactic) {
          const { x, y, z } = value.galactic
          return `${x}, ${y}, ${z}`
        }
        return 'Unknown'
      })()

      return (
        <div className="flex items-center space-x-2">
          <code className="font-mono text-sm bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100 px-2 py-1 rounded">
            {coordText}
          </code>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleCopyCoordinates(coordText)}
            className="p-1 h-6 w-6"
          >
            <ClipboardIcon className="h-3 w-3" />
          </Button>
        </div>
      )
    }),
    createColumn('economy', 'Economy', value => (
      <span className="capitalize">
        {value?.type?.replace('_', ' ') || 'Unknown'}
      </span>
    )),
    createColumn('conflict', 'Conflict', value => (
      <span
        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${getConflictBadgeClass(value?.name?.toLowerCase() || 'unknown')}`}
      >
        {value?.name || 'Unknown'}
      </span>
    )),
    createColumn('galaxy', 'Galaxy'),
    createColumn('createdAt', 'Created', value =>
      new Date(value).toLocaleDateString()
    ),
    ...(onEdit || onDelete
      ? [
          createActionColumn<System>(system => (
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
          )),
        ]
      : []),
  ]

  return (
    <DataTable
      columns={columns}
      data={systems}
      searchPlaceholder="Search systems..."
      className="w-full"
      searchable={false}
    />
  )
}

function getConflictBadgeClass(conflictLevel: string): string {
  switch (conflictLevel.toLowerCase()) {
    case 'peaceful':
      return 'bg-green-100 text-green-800 dark:bg-green-700 dark:text-green-300'
    case 'low':
    case 'low conflict':
      return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-700 dark:text-yellow-300'
    case 'medium':
    case 'medium conflict':
      return 'bg-orange-100 text-orange-800 dark:bg-orange-700 dark:text-orange-300'
    case 'high':
    case 'high conflict':
      return 'bg-red-100 text-red-800 dark:bg-red-700 dark:text-red-300'
    case 'aggressive':
      return 'bg-red-200 text-red-900 dark:bg-red-600 dark:text-red-100'
    default:
      return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
  }
}
