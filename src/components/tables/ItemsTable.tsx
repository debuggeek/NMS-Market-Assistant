import { ColumnDef } from '@tanstack/react-table'
import { Item, ITEM_RARITY_LABEL_MAP } from '../../types/item'
import { DataTable, createColumn, createActionColumn } from '../ui/DataTable'
import { Button } from '../ui/Button'
import { PencilIcon, TrashIcon } from '@heroicons/react/24/outline'
import { formatCurrency } from '../../utils/formatters'

interface ItemsTableProps {
  items: Item[]
  onEdit?: (item: Item) => void
  onDelete?: (item: Item) => void
  isLoading?: boolean
}

export function ItemsTable({
  items,
  onEdit,
  onDelete,
  isLoading,
}: ItemsTableProps) {
  const columns: ColumnDef<Item>[] = [
    createColumn('name', 'Name', (value, _item) => (
      <span className="text-gray-900 dark:text-gray-100 font-medium">
        {value || 'Unnamed Item'}
      </span>
    )),
    createColumn('category', 'Category', (value, _item) => (
      <span className="text-gray-900 dark:text-gray-100 capitalize">
        {value || 'Unknown'}
      </span>
    )),
    createColumn('rarity', 'Rarity', value => (
      <span
        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${getRarityBadgeClass(value)}`}
      >
        {ITEM_RARITY_LABEL_MAP[value as keyof typeof ITEM_RARITY_LABEL_MAP] ||
          value}
      </span>
    )),
    createColumn('baseValue', 'Base Value', value => (
      <span className="text-gray-900 dark:text-gray-100">
        {value ? formatCurrency(value) : '-'}
      </span>
    )),
    createColumn('stackSize', 'Stack Size', value => (
      <span className="text-gray-900 dark:text-gray-100">{value || 'N/A'}</span>
    )),
    createColumn('createdAt', 'Created', value => (
      <span className="text-gray-900 dark:text-gray-100">
        {new Date(value).toLocaleDateString()}
      </span>
    )),
    ...(onEdit || onDelete
      ? [
          createActionColumn<Item>(item => (
            <div className="flex items-center space-x-2">
              {onEdit && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onEdit(item)}
                  disabled={isLoading}
                >
                  <PencilIcon className="h-4 w-4" />
                </Button>
              )}
              {onDelete && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onDelete(item)}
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
      data={items}
      searchPlaceholder="Search items..."
      className="w-full"
      searchable={false}
    />
  )
}

function getRarityBadgeClass(rarity: string): string {
  switch (rarity) {
    case 'legendary':
      return 'bg-purple-100 text-purple-800 dark:bg-purple-700 dark:text-purple-300'
    case 'epic':
      return 'bg-indigo-100 text-indigo-800 dark:bg-indigo-700 dark:text-indigo-300'
    case 'rare':
      return 'bg-blue-100 text-blue-800 dark:bg-blue-700 dark:text-blue-300'
    case 'common':
      return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
    case 'abundant':
      return 'bg-green-100 text-green-800 dark:bg-green-700 dark:text-green-300'
    default:
      return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
  }
}
