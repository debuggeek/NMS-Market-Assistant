import { ColumnDef } from '@tanstack/react-table';
import { PriceWithDetails } from '../../types/price';
import { DataTable, createColumn, createActionColumn } from '../ui/DataTable';
import { Button } from '../ui/Button';
import { PencilIcon, TrashIcon, CheckCircleIcon } from '@heroicons/react/24/outline';
import { formatCurrency } from '../../utils/formatters';

interface PricesTableProps {
  prices: PriceWithDetails[];
  onEdit?: (price: PriceWithDetails) => void;
  onDelete?: (price: PriceWithDetails) => void;
  isLoading?: boolean;
}

export function PricesTable({ prices, onEdit, onDelete, isLoading }: PricesTableProps) {
  const calculateProfitMargin = (buyPrice?: number, sellPrice?: number): number | null => {
    if (buyPrice && sellPrice && buyPrice > 0 && sellPrice > 0) {
      return ((sellPrice - buyPrice) / buyPrice) * 100;
    }
    return null;
  };

  const columns: ColumnDef<PriceWithDetails>[] = [
    createColumn('item', 'Item', (item) => (
      <div>
        <div className="font-medium text-gray-900 dark:text-gray-100">
          {item?.name || 'Unknown Item'}
        </div>
        <div className="text-sm text-gray-500 dark:text-gray-400">
          {item?.category}
        </div>
      </div>
    )),
    createColumn('system', 'System', (system) => (
      <div>
        <div className="font-medium text-gray-900 dark:text-gray-100">
          {system?.name || 'Unknown System'}
        </div>
        <div className="text-sm text-gray-500 dark:text-gray-400 font-mono">
          {system?.coordinates}
        </div>
      </div>
    )),
    createColumn('stationType', 'Station Type', (value) => (
      <span className="capitalize">{value?.replace('_', ' ')}</span>
    )),
    createColumn('buyPrice', 'Buy Price', (value) => (
      value ? formatCurrency(value) : '-'
    )),
    createColumn('sellPrice', 'Sell Price', (value) => (
      value ? formatCurrency(value) : '-'
    )),
    {
      id: 'profitMargin',
      header: 'Profit Margin',
      cell: ({ row }) => {
        const { buyPrice, sellPrice } = row.original;
        const margin = calculateProfitMargin(buyPrice, sellPrice);

        if (margin === null) return '-';

        const isPositive = margin > 0;
        return (
          <span className={`font-medium ${isPositive ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
            {margin.toFixed(1)}%
          </span>
        );
      },
      enableSorting: true,
      sortingFn: (rowA, rowB) => {
        const marginA = calculateProfitMargin(rowA.original.buyPrice, rowA.original.sellPrice) || 0;
        const marginB = calculateProfitMargin(rowB.original.buyPrice, rowB.original.sellPrice) || 0;
        return marginA - marginB;
      }
    },
    createColumn('verified', 'Verified', (value) => (
      <div className="flex items-center">
        {value ? (
          <CheckCircleIcon className="h-4 w-4 text-green-500" />
        ) : (
          <span className="text-gray-400">-</span>
        )}
      </div>
    )),
    createColumn('timestamp', 'Updated', (value) => (
      <div className="text-sm">
        {new Date(value).toLocaleDateString()}
        <div className="text-xs text-gray-500 dark:text-gray-400">
          {new Date(value).toLocaleTimeString()}
        </div>
      </div>
    )),
    ...(onEdit || onDelete ? [
      createActionColumn<PriceWithDetails>((price) => (
        <div className="flex items-center space-x-2">
          {onEdit && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onEdit(price)}
              disabled={isLoading}
            >
              <PencilIcon className="h-4 w-4" />
            </Button>
          )}
          {onDelete && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onDelete(price)}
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
      data={prices}
      searchPlaceholder="Search prices..."
      className="w-full"
      globalFilterFn={(row, columnId, filterValue) => {
        // Custom search function to search across item name, system name, and coordinates
        const price = row.original as PriceWithDetails;
        const searchText = filterValue.toLowerCase();

        return (
          price.item?.name.toLowerCase().includes(searchText) ||
          price.system?.name.toLowerCase().includes(searchText) ||
          price.system?.coordinates.toLowerCase().includes(searchText) ||
          price.stationType.toLowerCase().includes(searchText)
        );
      }}
    />
  );
}