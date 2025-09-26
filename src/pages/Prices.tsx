import { useState } from 'react'
import {
  usePrices,
  useCreatePrice,
  useUpdatePrice,
  useDeletePrice,
} from '../api/prices'
import { useItems } from '../api/items'
import { useSystems } from '../api/systems'
import {
  PriceWithDetails,
  CreatePriceRequest,
  UpdatePriceRequest,
  STATION_TYPES,
} from '../types/price'
import type { System as SystemType } from '../types/system'
import { PricesTable } from '../components/tables/PricesTable'
import { PriceForm } from '../components/forms/PriceForm'
import { ImportExportControls } from '../components/data/ImportExportControls'
import { Modal } from '../components/ui/Modal'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { Button } from '../components/ui/Button'
import { SearchBar } from '../components/ui/SearchBar'
import { Select } from '../components/ui/Select'
import { LoadingState } from '../components/ui/LoadingState'
import { ErrorState } from '../components/ui/ErrorState'
import { EmptyState } from '../components/ui/EmptyState'
import { Toast } from '../components/ui/Toast'
import { PlusIcon } from '@heroicons/react/24/outline'

export default function Prices() {
  const [searchTerm, setSearchTerm] = useState('')
  const [itemFilter, setItemFilter] = useState<string>('')
  const [systemFilter, setSystemFilter] = useState<string>('')
  const [stationTypeFilter, setStationTypeFilter] = useState<string>('')
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [selectedPrice, setSelectedPrice] = useState<PriceWithDetails | null>(
    null
  )
  const [toastMessage, setToastMessage] = useState<{
    type: 'success' | 'error'
    message: string
  } | null>(null)

  // Build query parameters
  const queryParams = {
    ...(itemFilter && { itemId: itemFilter }),
    ...(systemFilter && { systemId: systemFilter }),
    ...(stationTypeFilter && { stationType: stationTypeFilter }),
  }

  // API hooks
  const {
    data: prices = [],
    isLoading,
    error,
    refetch,
  } = usePrices(queryParams)
  const { data: items = [] } = useItems()
  const { data: systems = [] } = useSystems()
  const createPriceMutation = useCreatePrice()
  const updatePriceMutation = useUpdatePrice()
  const deletePriceMutation = useDeletePrice()

  // Filter prices locally based on search term (searching item/system names)
  const filteredPrices = prices.filter(price => {
    if (!searchTerm) return true
    const searchLower = searchTerm.toLowerCase()
    return (
      price.item?.name.toLowerCase().includes(searchLower) ||
      price.system?.name.toLowerCase().includes(searchLower)
    )
  })

  // Handlers
  const handleAddPrice = () => {
    setSelectedPrice(null)
    setIsAddModalOpen(true)
  }

  const handleEditPrice = (price: PriceWithDetails) => {
    setSelectedPrice(price)
    setIsEditModalOpen(true)
  }

  const handleDeletePrice = (price: PriceWithDetails) => {
    setSelectedPrice(price)
    setIsDeleteDialogOpen(true)
  }

  const handleCreateSubmit = async (data: CreatePriceRequest) => {
    try {
      await createPriceMutation.mutateAsync(data)
      setIsAddModalOpen(false)
      setToastMessage({
        type: 'success',
        message: 'Price created successfully',
      })
      refetch()
    } catch (error) {
      setToastMessage({ type: 'error', message: 'Failed to create price' })
    }
  }

  const handleUpdateSubmit = async (data: UpdatePriceRequest) => {
    if (!selectedPrice) return
    try {
      await updatePriceMutation.mutateAsync({ id: selectedPrice.id, data })
      setIsEditModalOpen(false)
      setSelectedPrice(null)
      setToastMessage({
        type: 'success',
        message: 'Price updated successfully',
      })
      refetch()
    } catch (error) {
      setToastMessage({ type: 'error', message: 'Failed to update price' })
    }
  }

  const handleDeleteConfirm = async () => {
    if (!selectedPrice) return
    try {
      await deletePriceMutation.mutateAsync(selectedPrice.id)
      setIsDeleteDialogOpen(false)
      setSelectedPrice(null)
      setToastMessage({
        type: 'success',
        message: 'Price deleted successfully',
      })
      refetch()
    } catch (error) {
      setToastMessage({ type: 'error', message: 'Failed to delete price' })
    }
  }

  const handleCloseModals = () => {
    setIsAddModalOpen(false)
    setIsEditModalOpen(false)
    setIsDeleteDialogOpen(false)
    setSelectedPrice(null)
  }

  // Filter options
  const itemOptions = [
    { value: '', label: 'All Items' },
    ...items.map(item => ({
      value: item.id,
      label: item.name,
    })),
  ]

  const getSystemCoordinateLabel = (system: SystemType): string => {
    const coords = system.coordinates
    if (!coords) return ''
    if (typeof coords === 'string') return coords
    return coords.portal || coords.signalBooster || ''
  }

  const systemOptions = [
    { value: '', label: 'All Systems' },
    ...systems.map(system => {
      const coordinateLabel = getSystemCoordinateLabel(system)
      return {
        value: system.id,
        label: coordinateLabel
          ? `${system.name} (${coordinateLabel})`
          : system.name,
      }
    }),
  ]

  const stationTypeOptions = [
    { value: '', label: 'All Station Types' },
    ...Object.entries(STATION_TYPES).map(([value, label]) => ({
      value,
      label,
    })),
  ]

  if (error) {
    return (
      <div className="p-6">
        <ErrorState
          title="Failed to load prices"
          message="There was an error loading the price data. Please try again."
          onRetry={refetch}
        />
      </div>
    )
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Price Tracking
        </h1>
        <div className="flex items-center gap-3">
          <ImportExportControls dataType="prices" onImportComplete={refetch} />
          <Button onClick={handleAddPrice} className="flex items-center gap-2">
            <PlusIcon className="h-4 w-4" />
            Add Price
          </Button>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <SearchBar
            placeholder="Search items or systems..."
            value={searchTerm}
            onChange={setSearchTerm}
          />
          <Select
            value={itemFilter}
            onChange={setItemFilter}
            options={itemOptions}
            placeholder="Filter by item"
          />
          <Select
            value={systemFilter}
            onChange={setSystemFilter}
            options={systemOptions}
            placeholder="Filter by system"
          />
          <Select
            value={stationTypeFilter}
            onChange={setStationTypeFilter}
            options={stationTypeOptions}
            placeholder="Filter by station type"
          />
        </div>
      </div>

      {/* Prices Table */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
        {isLoading ? (
          <LoadingState message="Loading prices..." />
        ) : filteredPrices.length === 0 ? (
          <EmptyState
            title="No prices found"
            message={
              searchTerm || itemFilter || systemFilter || stationTypeFilter
                ? 'No prices match your current filters. Try adjusting your search criteria.'
                : 'Get started by adding your first price entry to the database.'
            }
            actionButton={
              <Button
                onClick={handleAddPrice}
                className="flex items-center gap-2"
              >
                <PlusIcon className="h-4 w-4" />
                Add First Price
              </Button>
            }
          />
        ) : (
          <div className="p-6">
            <PricesTable
              prices={filteredPrices}
              onEdit={handleEditPrice}
              onDelete={handleDeletePrice}
              isLoading={isLoading}
            />
          </div>
        )}
      </div>

      {/* Add Price Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={handleCloseModals}
        title="Add New Price"
        size="lg"
      >
        <PriceForm
          onSubmit={handleCreateSubmit}
          onCancel={handleCloseModals}
          isLoading={createPriceMutation.isPending}
          mode="create"
          items={items}
          systems={systems}
        />
      </Modal>

      {/* Edit Price Modal */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={handleCloseModals}
        title="Edit Price"
        size="lg"
      >
        {selectedPrice && (
          <PriceForm
            price={selectedPrice}
            onSubmit={handleUpdateSubmit}
            onCancel={handleCloseModals}
            isLoading={updatePriceMutation.isPending}
            mode="edit"
            items={items}
            systems={systems}
          />
        )}
      </Modal>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={isDeleteDialogOpen}
        onClose={handleCloseModals}
        onConfirm={handleDeleteConfirm}
        title="Delete Price"
        message={
          <div>
            <p>
              Are you sure you want to delete this price entry for "
              {selectedPrice?.item?.name}" at "{selectedPrice?.system?.name}"?
            </p>
            <p className="text-sm text-gray-500 mt-2">
              This action cannot be undone.
            </p>
          </div>
        }
        confirmText="Delete Price"
        type="danger"
        isLoading={deletePriceMutation.isPending}
      />

      {/* Toast Notifications */}
      {toastMessage && (
        <Toast
          type={toastMessage.type}
          message={toastMessage.message}
          onClose={() => setToastMessage(null)}
        />
      )}
    </div>
  )
}
