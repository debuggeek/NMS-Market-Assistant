import React, { useState, useRef, useEffect, forwardRef } from 'react';
import { clsx } from 'clsx';
import { ChevronDownIcon, XMarkIcon } from '@heroicons/react/24/outline';

export interface AutocompleteOption {
  value: string;
  label: string;
  subtitle?: string;
  disabled?: boolean;
}

export interface AutocompleteProps {
  options: AutocompleteOption[];
  value?: string;
  onChange: (_value: string) => void;
  onSearch?: (_query: string) => void;
  placeholder?: string;
  label?: string;
  error?: string;
  helperText?: string;
  loading?: boolean;
  disabled?: boolean;
  clearable?: boolean;
  emptyMessage?: string;
  className?: string;
  maxHeight?: number;
}

const Autocomplete = forwardRef<HTMLInputElement, AutocompleteProps>(
  ({
    options,
    value,
    onChange,
    onSearch,
    placeholder = 'Search...',
    label,
    error,
    helperText,
    loading = false,
    disabled = false,
    clearable = true,
    emptyMessage = 'No options found',
    className,
    maxHeight = 200
  }, _ref) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [highlightedIndex, setHighlightedIndex] = useState(-1);
    const containerRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const optionsRef = useRef<HTMLDivElement>(null);

    // Find the selected option
    const selectedOption = options.find(option => option.value === value);
    const displayValue = selectedOption?.label || searchQuery;

    // Filter options based on search query
    const filteredOptions = options.filter(option =>
      option.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
      option.subtitle?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    useEffect(() => {
      const handleClickOutside = (event: MouseEvent) => {
        if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
          setIsOpen(false);
          setSearchQuery('');
          setHighlightedIndex(-1);
        }
      };

      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const query = e.target.value;
      setSearchQuery(query);
      setIsOpen(true);
      setHighlightedIndex(-1);
      onSearch?.(query);
    };

    const handleInputFocus = () => {
      setIsOpen(true);
    };

    const handleOptionSelect = (option: AutocompleteOption) => {
      if (option.disabled) return;

      onChange(option.value);
      setSearchQuery('');
      setIsOpen(false);
      setHighlightedIndex(-1);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
      if (!isOpen) {
        if (e.key === 'ArrowDown' || e.key === 'Enter') {
          setIsOpen(true);
        }
        return;
      }

      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          setHighlightedIndex(prev =>
            prev < filteredOptions.length - 1 ? prev + 1 : 0
          );
          break;
        case 'ArrowUp':
          e.preventDefault();
          setHighlightedIndex(prev =>
            prev > 0 ? prev - 1 : filteredOptions.length - 1
          );
          break;
        case 'Enter':
          e.preventDefault();
          if (highlightedIndex >= 0 && filteredOptions[highlightedIndex]) {
            handleOptionSelect(filteredOptions[highlightedIndex]);
          }
          break;
        case 'Escape':
          setIsOpen(false);
          setSearchQuery('');
          setHighlightedIndex(-1);
          inputRef.current?.blur();
          break;
      }
    };

    const handleClear = () => {
      onChange('');
      setSearchQuery('');
      setIsOpen(false);
      setHighlightedIndex(-1);
      inputRef.current?.focus();
    };

    const baseStyles = 'flex h-10 w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50';

    return (
      <div className={clsx('relative w-full', className)} ref={containerRef}>
        {label && (
          <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 text-gray-700 dark:text-gray-300 mb-2 block">
            {label}
          </label>
        )}

        <div className="relative">
          <input
            ref={inputRef}
            type="text"
            value={isOpen ? searchQuery : displayValue}
            onChange={handleInputChange}
            onFocus={handleInputFocus}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={disabled || loading}
            className={clsx(
              baseStyles,
              error && 'border-red-500 focus-visible:ring-red-500',
              'pr-8'
            )}
          />

          <div className="absolute inset-y-0 right-0 flex items-center pr-2">
            {loading ? (
              <svg className="animate-spin h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24">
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
            ) : clearable && value ? (
              <button
                type="button"
                onClick={handleClear}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                tabIndex={-1}
              >
                <XMarkIcon className="h-4 w-4" />
              </button>
            ) : (
              <ChevronDownIcon
                className={clsx(
                  'h-4 w-4 text-gray-400 transition-transform',
                  isOpen && 'transform rotate-180'
                )}
              />
            )}
          </div>
        </div>

        {/* Options Dropdown */}
        {isOpen && (
          <div
            ref={optionsRef}
            className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md shadow-lg"
            style={{ maxHeight }}
          >
            <div className="overflow-auto max-h-full">
              {filteredOptions.length === 0 ? (
                <div className="px-3 py-2 text-sm text-gray-500 dark:text-gray-400">
                  {emptyMessage}
                </div>
              ) : (
                filteredOptions.map((option, index) => (
                  <div
                    key={option.value}
                    className={clsx(
                      'px-3 py-2 cursor-pointer text-sm',
                      'hover:bg-gray-100 dark:hover:bg-gray-700',
                      highlightedIndex === index && 'bg-gray-100 dark:bg-gray-700',
                      option.disabled && 'opacity-50 cursor-not-allowed'
                    )}
                    onClick={() => handleOptionSelect(option)}
                    onMouseEnter={() => setHighlightedIndex(index)}
                  >
                    <div className="text-gray-900 dark:text-gray-100">
                      {option.label}
                    </div>
                    {option.subtitle && (
                      <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        {option.subtitle}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {error && (
          <p className="text-sm text-red-500 mt-1">{error}</p>
        )}
        {helperText && !error && (
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{helperText}</p>
        )}
      </div>
    );
  }
);

Autocomplete.displayName = 'Autocomplete';

export { Autocomplete };