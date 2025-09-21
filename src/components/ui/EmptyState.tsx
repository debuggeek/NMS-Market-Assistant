import { ReactNode } from 'react';
import { Button } from './Button';
import { Card } from './Card';
import { clsx } from 'clsx';
import {
  InboxIcon,
  PlusIcon,
  MagnifyingGlassIcon,
  DocumentTextIcon
} from '@heroicons/react/24/outline';

export interface EmptyStateProps {
  title?: string;
  message?: string;
  icon?: ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  type?: 'default' | 'search' | 'create' | 'data';
  className?: string;
  children?: ReactNode;
}

export function EmptyState({
  title,
  message,
  icon,
  actionLabel,
  onAction,
  type = 'default',
  className,
  children
}: EmptyStateProps) {
  const getIcon = () => {
    if (icon) return icon;

    switch (type) {
      case 'search':
        return <MagnifyingGlassIcon className="h-12 w-12 text-gray-400" />;
      case 'create':
        return <PlusIcon className="h-12 w-12 text-gray-400" />;
      case 'data':
        return <DocumentTextIcon className="h-12 w-12 text-gray-400" />;
      default:
        return <InboxIcon className="h-12 w-12 text-gray-400" />;
    }
  };

  const getDefaultTitle = () => {
    switch (type) {
      case 'search':
        return 'No results found';
      case 'create':
        return 'Get started';
      case 'data':
        return 'No data available';
      default:
        return 'Nothing here yet';
    }
  };

  const getDefaultMessage = () => {
    switch (type) {
      case 'search':
        return 'Try adjusting your search terms or filters.';
      case 'create':
        return 'Create your first item to get started.';
      case 'data':
        return 'There is no data to display at the moment.';
      default:
        return 'This area will show content when it becomes available.';
    }
  };

  const getDefaultActionLabel = () => {
    switch (type) {
      case 'search':
        return 'Clear filters';
      case 'create':
        return 'Create new';
      case 'data':
        return 'Refresh';
      default:
        return 'Take action';
    }
  };

  return (
    <div className={clsx('flex items-center justify-center py-12', className)}>
      <Card className="max-w-md w-full">
        <div className="p-8 text-center">
          <div className="flex justify-center mb-4">
            {getIcon()}
          </div>

          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            {title || getDefaultTitle()}
          </h3>

          <p className="text-gray-600 dark:text-gray-400 mb-4">
            {message || getDefaultMessage()}
          </p>

          {children && (
            <div className="mb-4">
              {children}
            </div>
          )}

          {onAction && (
            <Button onClick={onAction}>
              {actionLabel || getDefaultActionLabel()}
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}

// Specialized empty states
export function NoItemsFound({ onCreateNew }: { onCreateNew?: () => void }) {
  return (
    <EmptyState
      type="create"
      title="No items found"
      message="Start by adding your first trading item to track prices across systems."
      actionLabel="Add Item"
      onAction={onCreateNew}
      icon={<InboxIcon className="h-12 w-12 text-gray-400" />}
    />
  );
}

export function NoSystemsFound({ onCreateNew }: { onCreateNew?: () => void }) {
  return (
    <EmptyState
      type="create"
      title="No systems found"
      message="Add star systems to start tracking their market conditions and prices."
      actionLabel="Add System"
      onAction={onCreateNew}
      icon={<InboxIcon className="h-12 w-12 text-gray-400" />}
    />
  );
}

export function NoPricesFound({ onCreateNew }: { onCreateNew?: () => void }) {
  return (
    <EmptyState
      type="create"
      title="No price data found"
      message="Start collecting price information to analyze market trends and find profitable trades."
      actionLabel="Add Price"
      onAction={onCreateNew}
      icon={<InboxIcon className="h-12 w-12 text-gray-400" />}
    />
  );
}

export function NoSearchResults({
  searchTerm,
  onClearSearch
}: {
  searchTerm?: string;
  onClearSearch?: () => void;
}) {
  return (
    <EmptyState
      type="search"
      title="No results found"
      message={
        searchTerm
          ? `No results match "${searchTerm}". Try a different search term.`
          : "No results match your current search criteria."
      }
      actionLabel="Clear search"
      onAction={onClearSearch}
    />
  );
}