import { useState, useCallback, useEffect, useRef, forwardRef } from 'react'
import type { ChangeEvent, KeyboardEvent } from 'react'
import { clsx } from 'clsx'
import { MagnifyingGlassIcon, XMarkIcon } from '@heroicons/react/24/outline'

export interface SearchBarProps {
  value?: string
  onChange: (_value: string) => void
  onSearch?: (_value: string) => void
  placeholder?: string
  className?: string
  disabled?: boolean
  loading?: boolean
  debounceMs?: number
  clearable?: boolean
  size?: 'sm' | 'md' | 'lg'
}

const SearchBar = forwardRef<HTMLInputElement, SearchBarProps>(
  (
    {
      value = '',
      onChange,
      onSearch,
      placeholder = 'Search...',
      className,
      disabled = false,
      loading = false,
      debounceMs = 300,
      clearable = true,
      size = 'md',
    },
    ref
  ) => {
    const [internalValue, setInternalValue] = useState(value)
    const lastEmittedRef = useRef(value)

    // Debounced search effect
    useEffect(() => {
      const handler = setTimeout(() => {
        if (!onSearch) {
          return
        }

        if (lastEmittedRef.current === internalValue) {
          return
        }

        onSearch(internalValue)
        lastEmittedRef.current = internalValue
      }, debounceMs)

      return () => clearTimeout(handler)
    }, [internalValue, onSearch, debounceMs, lastEmittedRef])

    // Sync with external value changes
    useEffect(() => {
      setInternalValue(value)
    }, [value])

    const handleInputChange = useCallback(
      (e: ChangeEvent<HTMLInputElement>) => {
        const newValue = e.target.value
        setInternalValue(newValue)
        onChange(newValue)
      },
      [onChange]
    )

    const handleClear = useCallback(() => {
      setInternalValue('')
      onChange('')
      onSearch?.('')
      lastEmittedRef.current = ''
    }, [onChange, onSearch, lastEmittedRef])

    const handleKeyDown = useCallback(
      (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
          e.preventDefault()
          onSearch?.(internalValue)
          lastEmittedRef.current = internalValue
        } else if (e.key === 'Escape') {
          handleClear()
        }
      },
      [internalValue, onSearch, handleClear, lastEmittedRef]
    )

    const sizeClasses = {
      sm: 'h-8 text-sm',
      md: 'h-10 text-sm',
      lg: 'h-12 text-base',
    }

    const paddingClasses = {
      sm: 'pl-8 pr-8',
      md: 'pl-10 pr-10',
      lg: 'pl-12 pr-12',
    }

    const iconSizes = {
      sm: 'h-3 w-3',
      md: 'h-4 w-4',
      lg: 'h-5 w-5',
    }

    const iconPositions = {
      sm: 'left-2.5',
      md: 'left-3',
      lg: 'left-4',
    }

    const clearPositions = {
      sm: 'right-2.5',
      md: 'right-3',
      lg: 'right-4',
    }

    return (
      <div className={clsx('relative', className)}>
        {/* Search Icon */}
        <div
          className={clsx(
            'absolute inset-y-0 flex items-center pointer-events-none',
            iconPositions[size]
          )}
        >
          {loading ? (
            <svg
              className={clsx('animate-spin text-gray-400', iconSizes[size])}
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
          ) : (
            <MagnifyingGlassIcon
              className={clsx('text-gray-400', iconSizes[size])}
            />
          )}
        </div>

        {/* Input Field */}
        <input
          ref={ref}
          type="text"
          value={internalValue}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled || loading}
          className={clsx(
            'w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 ring-offset-background placeholder:text-gray-400 dark:placeholder:text-gray-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
            sizeClasses[size],
            paddingClasses[size]
          )}
        />

        {/* Clear Button */}
        {clearable && internalValue && !loading && (
          <button
            type="button"
            onClick={handleClear}
            className={clsx(
              'absolute inset-y-0 flex items-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-300',
              clearPositions[size]
            )}
            tabIndex={-1}
          >
            <XMarkIcon className={iconSizes[size]} />
          </button>
        )}
      </div>
    )
  }
)

SearchBar.displayName = 'SearchBar'

export { SearchBar }
