import { useState, useRef } from 'react'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Modal'
import { Select } from '../ui/Select'
import { Toast } from '../ui/Toast'
import { LoadingSpinner } from '../ui/LoadingSpinner'
import {
  useExportAll,
  useExportCSV,
  useImportJSON,
  useImportCSV,
  useValidateImport,
  downloadBlob,
  generateExportFilename,
} from '../../api/importExport'
import {
  ArrowDownTrayIcon,
  ArrowUpTrayIcon,
  DocumentIcon,
  TableCellsIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
} from '@heroicons/react/24/outline'

interface ImportExportControlsProps {
  dataType?: 'items' | 'systems' | 'prices' | 'all'
  onImportComplete?: () => void
  className?: string
}

export function ImportExportControls({
  dataType = 'all',
  onImportComplete,
  className = '',
}: ImportExportControlsProps) {
  const [isExportModalOpen, setIsExportModalOpen] = useState(false)
  const [isImportModalOpen, setIsImportModalOpen] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [importType, setImportType] = useState<'json' | 'csv'>('json')
  const [exportFormat, setExportFormat] = useState<'json' | 'csv'>('json')
  const [importOptions, setImportOptions] = useState({
    skipDuplicates: true,
    overwriteExisting: false,
    validateOnly: false,
  })
  const [toastMessage, setToastMessage] = useState<{
    type: 'success' | 'error' | 'warning'
    message: string
  } | null>(null)
  const [validationResult, setValidationResult] = useState<any>(null)

  const fileInputRef = useRef<HTMLInputElement>(null)

  // API hooks
  const exportAllMutation = useExportAll()
  const exportCSVMutation = useExportCSV()
  const importJSONMutation = useImportJSON()
  const importCSVMutation = useImportCSV()
  const validateImportMutation = useValidateImport()

  const isLoading =
    exportAllMutation.isPending ||
    exportCSVMutation.isPending ||
    importJSONMutation.isPending ||
    importCSVMutation.isPending ||
    validateImportMutation.isPending

  // Export handlers
  const handleExportAll = async () => {
    try {
      const blob = await exportAllMutation.mutateAsync()
      downloadBlob(blob, generateExportFilename('all', 'json'))
      setToastMessage({
        type: 'success',
        message: 'Data exported successfully!',
      })
      setIsExportModalOpen(false)
    } catch (error) {
      setToastMessage({ type: 'error', message: 'Failed to export data' })
    }
  }

  const handleExportCSV = async () => {
    if (dataType === 'all') {
      setToastMessage({
        type: 'error',
        message: 'Please select a specific data type for CSV export',
      })
      return
    }

    try {
      const blob = await exportCSVMutation.mutateAsync({ type: dataType })
      downloadBlob(blob, generateExportFilename(dataType, 'csv'))
      setToastMessage({
        type: 'success',
        message: `${dataType} exported to CSV successfully!`,
      })
      setIsExportModalOpen(false)
    } catch (error) {
      setToastMessage({
        type: 'error',
        message: `Failed to export ${dataType} to CSV`,
      })
    }
  }

  // Import handlers
  const handleFileSelect = (event: { target: { files?: FileList | null } }) => {
    const file = event.target.files?.[0]
    if (file) {
      setSelectedFile(file)
      setValidationResult(null)

      // Auto-detect format based on file extension
      if (file.name.endsWith('.csv')) {
        setImportType('csv')
      } else if (file.name.endsWith('.json')) {
        setImportType('json')
      }
    }
  }

  const handleValidateImport = async () => {
    if (!selectedFile || importType !== 'json') return

    try {
      const result = await validateImportMutation.mutateAsync(selectedFile)
      setValidationResult(result)

      if (result.valid) {
        setToastMessage({ type: 'success', message: 'File validation passed!' })
      } else {
        setToastMessage({
          type: 'warning',
          message: 'File has validation issues. Check details below.',
        })
      }
    } catch (error) {
      setToastMessage({ type: 'error', message: 'Failed to validate file' })
    }
  }

  const handleImport = async () => {
    if (!selectedFile) return

    try {
      let result

      if (importType === 'json') {
        result = await importJSONMutation.mutateAsync({
          file: selectedFile,
          options: importOptions,
        })
      } else {
        if (dataType === 'all') {
          setToastMessage({
            type: 'error',
            message: 'Please select a specific data type for CSV import',
          })
          return
        }
        result = await importCSVMutation.mutateAsync({
          type: dataType,
          file: selectedFile,
          options: {
            skipDuplicates: importOptions.skipDuplicates,
            overwriteExisting: importOptions.overwriteExisting,
          },
        })
      }

      if (result.success) {
        setToastMessage({
          type: 'success',
          message: `Import completed! ${result.itemsImported + result.systemsImported + result.pricesImported} records imported.`,
        })
        setIsImportModalOpen(false)
        setSelectedFile(null)
        onImportComplete?.()
      } else {
        setToastMessage({
          type: 'error',
          message: result.message || 'Import failed',
        })
      }
    } catch (error) {
      setToastMessage({ type: 'error', message: 'Failed to import data' })
    }
  }

  const handleCloseModals = () => {
    setIsExportModalOpen(false)
    setIsImportModalOpen(false)
    setSelectedFile(null)
    setValidationResult(null)
  }

  // Export format options
  const exportFormatOptions = [
    { value: 'json', label: 'JSON (Complete data with relationships)' },
    ...(dataType !== 'all'
      ? [{ value: 'csv', label: 'CSV (Table format for spreadsheets)' }]
      : []),
  ]

  // Import type options
  const importTypeOptions = [
    { value: 'json', label: 'JSON (Complete data import)' },
    ...(dataType !== 'all'
      ? [{ value: 'csv', label: 'CSV (Table data import)' }]
      : []),
  ]

  return (
    <>
      <div className={`flex flex-wrap gap-2 ${className}`}>
        {/* Export Button */}
        <Button
          variant="outline"
          onClick={() => setIsExportModalOpen(true)}
          className="flex items-center gap-2"
          disabled={isLoading}
        >
          <ArrowDownTrayIcon className="h-4 w-4" />
          Export
        </Button>

        {/* Import Button */}
        <Button
          variant="outline"
          onClick={() => setIsImportModalOpen(true)}
          className="flex items-center gap-2"
          disabled={isLoading}
        >
          <ArrowUpTrayIcon className="h-4 w-4" />
          Import
        </Button>
      </div>

      {/* Export Modal */}
      <Modal
        isOpen={isExportModalOpen}
        onClose={handleCloseModals}
        title="Export Data"
        size="md"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Export Format
            </label>
            <Select
              value={exportFormat}
              onChange={setExportFormat}
              options={exportFormatOptions}
            />
          </div>

          <div className="flex justify-end space-x-4">
            <Button variant="outline" onClick={handleCloseModals}>
              Cancel
            </Button>
            <Button
              onClick={
                exportFormat === 'json' ? handleExportAll : handleExportCSV
              }
              loading={isLoading}
              disabled={isLoading}
              className="flex items-center gap-2"
            >
              {exportFormat === 'json' ? (
                <DocumentIcon className="h-4 w-4" />
              ) : (
                <TableCellsIcon className="h-4 w-4" />
              )}
              Export {exportFormat.toUpperCase()}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Import Modal */}
      <Modal
        isOpen={isImportModalOpen}
        onClose={handleCloseModals}
        title="Import Data"
        size="lg"
      >
        <div className="space-y-6">
          {/* File Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Select File
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,.csv"
              onChange={handleFileSelect}
              className="block w-full text-sm text-gray-500 dark:text-gray-400
                file:mr-4 file:py-2 file:px-4
                file:rounded-full file:border-0
                file:text-sm file:font-semibold
                file:bg-blue-50 file:text-blue-700
                hover:file:bg-blue-100
                dark:file:bg-blue-900 dark:file:text-blue-300"
            />
          </div>

          {selectedFile && (
            <>
              {/* Import Type */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Import Type
                </label>
                <Select
                  value={importType}
                  onChange={value => setImportType(value as 'json' | 'csv')}
                  options={importTypeOptions}
                />
              </div>

              {/* Import Options */}
              <div className="space-y-3">
                <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Import Options
                </h4>

                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={importOptions.skipDuplicates}
                    onChange={e =>
                      setImportOptions(prev => ({
                        ...prev,
                        skipDuplicates: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">
                    Skip duplicate records
                  </span>
                </label>

                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={importOptions.overwriteExisting}
                    onChange={e =>
                      setImportOptions(prev => ({
                        ...prev,
                        overwriteExisting: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">
                    Overwrite existing records
                  </span>
                </label>

                {importType === 'json' && (
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={importOptions.validateOnly}
                      onChange={e =>
                        setImportOptions(prev => ({
                          ...prev,
                          validateOnly: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">
                      Validate only (don't import)
                    </span>
                  </label>
                )}
              </div>

              {/* Validation Results */}
              {importType === 'json' && (
                <div className="space-y-3">
                  <Button
                    variant="outline"
                    onClick={handleValidateImport}
                    loading={validateImportMutation.isPending}
                    disabled={validateImportMutation.isPending}
                    className="flex items-center gap-2"
                  >
                    <CheckCircleIcon className="h-4 w-4" />
                    Validate File
                  </Button>

                  {validationResult && (
                    <div className="p-4 rounded-lg border">
                      <div className="flex items-center gap-2 mb-2">
                        {validationResult.valid ? (
                          <CheckCircleIcon className="h-5 w-5 text-green-500" />
                        ) : (
                          <ExclamationTriangleIcon className="h-5 w-5 text-yellow-500" />
                        )}
                        <span className="font-medium">
                          Validation{' '}
                          {validationResult.valid ? 'Passed' : 'Issues Found'}
                        </span>
                      </div>

                      {validationResult.summary && (
                        <div className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                          Found: {validationResult.summary.itemCount} items,{' '}
                          {validationResult.summary.systemCount} systems,{' '}
                          {validationResult.summary.priceCount} prices
                        </div>
                      )}

                      {validationResult.errors?.length > 0 && (
                        <div className="text-sm text-red-600 dark:text-red-400">
                          <strong>Errors:</strong>
                          <ul className="list-disc list-inside">
                            {validationResult.errors.map(
                              (error: string, index: number) => (
                                <li key={index}>{error}</li>
                              )
                            )}
                          </ul>
                        </div>
                      )}

                      {validationResult.warnings?.length > 0 && (
                        <div className="text-sm text-yellow-600 dark:text-yellow-400">
                          <strong>Warnings:</strong>
                          <ul className="list-disc list-inside">
                            {validationResult.warnings.map(
                              (warning: string, index: number) => (
                                <li key={index}>{warning}</li>
                              )
                            )}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          <div className="flex justify-end space-x-4">
            <Button variant="outline" onClick={handleCloseModals}>
              Cancel
            </Button>
            <Button
              onClick={handleImport}
              loading={isLoading}
              disabled={!selectedFile || isLoading}
              className="flex items-center gap-2"
            >
              <ArrowUpTrayIcon className="h-4 w-4" />
              Import Data
            </Button>
          </div>
        </div>
      </Modal>

      {/* Toast Notifications */}
      {toastMessage && (
        <Toast
          type={toastMessage.type}
          message={toastMessage.message}
          onClose={() => setToastMessage(null)}
        />
      )}

      {/* Loading Overlay */}
      {isLoading && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 flex items-center space-x-3">
            <LoadingSpinner size="md" />
            <span className="text-gray-900 dark:text-white">
              Processing data...
            </span>
          </div>
        </div>
      )}
    </>
  )
}
