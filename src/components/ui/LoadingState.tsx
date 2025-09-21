import { ReactNode } from 'react';
import { LoadingSpinner } from './LoadingSpinner';
import { Card } from './Card';
import { clsx } from 'clsx';

export interface LoadingStateProps {
  isLoading: boolean;
  children: ReactNode;
  loadingText?: string;
  spinnerSize?: 'sm' | 'md' | 'lg' | 'xl';
  overlay?: boolean;
  className?: string;
}

export function LoadingState({
  isLoading,
  children,
  loadingText = 'Loading...',
  spinnerSize = 'md',
  overlay = false,
  className
}: LoadingStateProps) {
  if (!isLoading) {
    return <>{children}</>;
  }

  if (overlay) {
    return (
      <div className={clsx('relative', className)}>
        {children}
        <div className="absolute inset-0 bg-white dark:bg-gray-800 bg-opacity-75 dark:bg-opacity-75 flex items-center justify-center z-10">
          <div className="flex flex-col items-center space-y-2">
            <LoadingSpinner size={spinnerSize} />
            <span className="text-sm text-gray-600 dark:text-gray-400">
              {loadingText}
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={clsx('flex items-center justify-center py-12', className)}>
      <div className="flex flex-col items-center space-y-4">
        <LoadingSpinner size={spinnerSize} />
        <p className="text-lg text-gray-600 dark:text-gray-400">
          {loadingText}
        </p>
      </div>
    </div>
  );
}

// Skeleton loading components
export interface SkeletonProps {
  className?: string;
  width?: string | number;
  height?: string | number;
  rounded?: boolean;
  count?: number;
}

export function Skeleton({
  className,
  width,
  height,
  rounded = false,
  count = 1
}: SkeletonProps) {
  const skeletonStyle = {
    width: typeof width === 'number' ? `${width}px` : width,
    height: typeof height === 'number' ? `${height}px` : height
  };

  const skeletonItems = Array.from({ length: count }, (_, index) => (
    <div
      key={index}
      className={clsx(
        'animate-pulse bg-gray-200 dark:bg-gray-700',
        rounded ? 'rounded-full' : 'rounded',
        className
      )}
      style={skeletonStyle}
    />
  ));

  if (count === 1) {
    return skeletonItems[0];
  }

  return <div className="space-y-2">{skeletonItems}</div>;
}

// Table skeleton
export function TableSkeleton({ rows = 5, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <Card>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 dark:bg-gray-800">
            <tr>
              {Array.from({ length: cols }).map((_, colIndex) => (
                <th key={colIndex} className="px-4 py-3 text-left">
                  <Skeleton height="16px" width="80px" />
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
            {Array.from({ length: rows }).map((_, rowIndex) => (
              <tr key={rowIndex}>
                {Array.from({ length: cols }).map((_, colIndex) => (
                  <td key={colIndex} className="px-4 py-3 whitespace-nowrap">
                    <Skeleton height="16px" width="60px" />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

// Card skeleton
export function CardSkeleton({ count = 1 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }).map((_, index) => (
        <Card key={index} className="p-6">
          <div className="space-y-4">
            <Skeleton height="24px" width="60%" />
            <div className="space-y-2">
              <Skeleton height="16px" width="100%" />
              <Skeleton height="16px" width="80%" />
              <Skeleton height="16px" width="90%" />
            </div>
          </div>
        </Card>
      ))}
    </>
  );
}