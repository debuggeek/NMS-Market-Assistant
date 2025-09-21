import { ReactNode } from 'react';
import { Button } from './Button';
import { Card } from './Card';
import { clsx } from 'clsx';
import {
  ExclamationTriangleIcon,
  XCircleIcon,
  WifiIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline';

export interface ErrorStateProps {
  error?: Error | string | null;
  title?: string;
  message?: string;
  onRetry?: () => void;
  retryText?: string;
  showError?: boolean;
  type?: 'error' | 'warning' | 'network' | 'notFound';
  className?: string;
  children?: ReactNode;
}

export function ErrorState({
  error,
  title,
  message,
  onRetry,
  retryText = 'Try Again',
  showError = false,
  type = 'error',
  className,
  children
}: ErrorStateProps) {
  const getIcon = () => {
    switch (type) {
      case 'error':
        return <XCircleIcon className="h-12 w-12 text-red-500" />;
      case 'warning':
        return <ExclamationTriangleIcon className="h-12 w-12 text-yellow-500" />;
      case 'network':
        return <WifiIcon className="h-12 w-12 text-red-500" />;
      case 'notFound':
        return <ExclamationTriangleIcon className="h-12 w-12 text-gray-400" />;
      default:
        return <XCircleIcon className="h-12 w-12 text-red-500" />;
    }
  };

  const getDefaultTitle = () => {
    switch (type) {
      case 'error':
        return 'Something went wrong';
      case 'warning':
        return 'Warning';
      case 'network':
        return 'Connection Error';
      case 'notFound':
        return 'Not Found';
      default:
        return 'Error';
    }
  };

  const getDefaultMessage = () => {
    switch (type) {
      case 'error':
        return 'An unexpected error occurred. Please try again.';
      case 'warning':
        return 'Please check your input and try again.';
      case 'network':
        return 'Unable to connect to the server. Please check your internet connection and try again.';
      case 'notFound':
        return 'The requested resource could not be found.';
      default:
        return 'An error occurred. Please try again.';
    }
  };

  const errorMessage = typeof error === 'string' ? error : error?.message;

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

          {showError && errorMessage && (
            <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md">
              <p className="text-sm text-red-700 dark:text-red-400 font-mono">
                {errorMessage}
              </p>
            </div>
          )}

          {children && (
            <div className="mb-4">
              {children}
            </div>
          )}

          {onRetry && (
            <Button onClick={onRetry} className="flex items-center space-x-2">
              <ArrowPathIcon className="h-4 w-4" />
              <span>{retryText}</span>
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}

// Inline error component for forms
export interface InlineErrorProps {
  error?: Error | string | null;
  className?: string;
}

export function InlineError({ error, className }: InlineErrorProps) {
  if (!error) return null;

  const errorMessage = typeof error === 'string' ? error : error.message;

  return (
    <div className={clsx('flex items-center space-x-2 text-red-600 dark:text-red-400', className)}>
      <XCircleIcon className="h-4 w-4 flex-shrink-0" />
      <span className="text-sm">{errorMessage}</span>
    </div>
  );
}

// Error boundary fallback
export interface ErrorFallbackProps {
  error: Error;
  resetError: () => void;
}

export function ErrorFallback({ error, resetError }: ErrorFallbackProps) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
      <Card className="max-w-lg w-full mx-4">
        <div className="p-8 text-center">
          <div className="flex justify-center mb-4">
            <XCircleIcon className="h-16 w-16 text-red-500" />
          </div>

          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            Application Error
          </h1>

          <p className="text-gray-600 dark:text-gray-400 mb-6">
            Something went wrong and the application crashed. This error has been logged.
          </p>

          <details className="mb-6 text-left">
            <summary className="cursor-pointer text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white">
              Error Details
            </summary>
            <div className="mt-2 p-4 bg-gray-100 dark:bg-gray-800 rounded-md">
              <pre className="text-xs text-gray-600 dark:text-gray-400 whitespace-pre-wrap overflow-x-auto">
                {error.message}
                {error.stack && (
                  <>
                    {'\n\n'}
                    {error.stack}
                  </>
                )}
              </pre>
            </div>
          </details>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button onClick={resetError} variant="primary">
              Try Again
            </Button>
            <Button
              onClick={() => window.location.reload()}
              variant="outline"
            >
              Reload Page
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}