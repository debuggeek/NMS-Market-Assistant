import { useMemo, useState } from 'react'
import {
  useItems,
  useCreateItem,
  useUpdateItem,
  useDeleteItem,
} from '../api/items'
import {
  Item,
  CreateItemRequest,
  UpdateItemRequest,
  ITEM_RARITIES,
  ITEM_RARITY_TIER_MAP,
} from '../types/item'
import { ItemsTable } from '../components/tables/ItemsTable'
import { ItemForm } from '../components/forms/ItemForm'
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
import { ITEM_CATEGORIES } from '../types/item'
import { PlusIcon } from '@heroicons/react/24/outline'

export default function Items() {
  const [searchTerm, setSearchTerm] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<string>('')
  const [rarityFilter, setRarityFilter] = useState<string>('')
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [selectedItem, setSelectedItem] = useState<Item | null>(null)
  const [toastMessage, setToastMessage] = useState<{
    type: 'success' | 'error'
    message: string
  } | null>(null)

  // Build query parameters
  const rarityTierFilter = rarityFilter
    ? ITEM_RARITY_TIER_MAP[rarityFilter as keyof typeof ITEM_RARITY_TIER_MAP]
    : undefined

  const queryParams = {
    ...(searchTerm && { search: searchTerm }),
    ...(categoryFilter && { category: categoryFilter }),
    ...(rarityTierFilter && { rarityTier: rarityTierFilter }),
    limit: 200,
    sortBy: 'createdAt',
    sortOrder: 'desc' as const,
  }

  // API hooks
  const { data: items = [], isLoading, error, refetch } = useItems(queryParams)
  const createItemMutation = useCreateItem()
  const updateItemMutation = useUpdateItem()
  const deleteItemMutation = useDeleteItem()

  const filteredItems = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase()

    return items.filter(item => {
      const matchesSearch = normalizedSearch
        ? item.name.toLowerCase().includes(normalizedSearch) ||
          item.category?.toLowerCase().includes(normalizedSearch) ||
          item.description?.toLowerCase().includes(normalizedSearch)
        : true

      const matchesCategory = categoryFilter
        ? item.category === categoryFilter
        : true

      const matchesRarity = rarityFilter ? item.rarity === rarityFilter : true

      return matchesSearch && matchesCategory && matchesRarity
    })
  }, [items, searchTerm, categoryFilter, rarityFilter])

  const hasActiveFilters = Boolean(searchTerm || categoryFilter || rarityFilter)
  const showAddFirstItemAction = items.length === 0

  // Handlers
  const handleAddItem = () => {
    setSelectedItem(null)
    setIsAddModalOpen(true)
  }

  const handleEditItem = (item: Item) => {
    setSelectedItem(item)
    setIsEditModalOpen(true)
  }

  const handleDeleteItem = (item: Item) => {
    setSelectedItem(item)
    setIsDeleteDialogOpen(true)
  }

  const handleCreateSubmit = async (data: CreateItemRequest) => {
    try {
      await createItemMutation.mutateAsync(data)
      setIsAddModalOpen(false)
      setToastMessage({ type: 'success', message: 'Item created successfully' })
      refetch()
    } catch (error) {
      setToastMessage({ type: 'error', message: 'Failed to create item' })
    }
  }

  const handleUpdateSubmit = async (data: UpdateItemRequest) => {
    if (!selectedItem) return
    try {
      await updateItemMutation.mutateAsync({ id: selectedItem.id, data })
      setIsEditModalOpen(false)
      setSelectedItem(null)
      setToastMessage({ type: 'success', message: 'Item updated successfully' })
      refetch()
    } catch (error) {
      setToastMessage({ type: 'error', message: 'Failed to update item' })
    }
  }

  const handleDeleteConfirm = async () => {
    if (!selectedItem) return
    try {
      await deleteItemMutation.mutateAsync(selectedItem.id)
      setIsDeleteDialogOpen(false)
      setSelectedItem(null)
      setToastMessage({ type: 'success', message: 'Item deleted successfully' })
      refetch()
    } catch (error) {
      setToastMessage({ type: 'error', message: 'Failed to delete item' })
    }
  }

  const handleCloseModals = () => {
    setIsAddModalOpen(false)
    setIsEditModalOpen(false)
    setIsDeleteDialogOpen(false)
    setSelectedItem(null)
  }

  // Filter options
  const categoryOptions = [
    { value: '', label: 'All Categories' },
    ...ITEM_CATEGORIES.map(category => ({
      value: category,
      label: category,
    })),
  ]

  const rarityOptions = [
    { value: '', label: 'All Rarities' },
    ...ITEM_RARITIES.map(rarity => ({
      value: rarity.key,
      label: rarity.label,
    })),
  ]

  if (error) {
    return (
      <div className="p-6">
        <ErrorState
          title="Failed to load items"
          message="There was an error loading the items. Please try again."
          onRetry={refetch}
        />
      </div>
    )
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Items Management
        </h1>
        <div className="flex items-center gap-3">
          <ImportExportControls dataType="items" onImportComplete={refetch} />
          <Button onClick={handleAddItem} className="flex items-center gap-2">
            <PlusIcon className="h-4 w-4" />
            Add Item
          </Button>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <SearchBar
            placeholder="Search items..."
            value={searchTerm}
            onChange={setSearchTerm}
          />
          <Select
            value={categoryFilter}
            onChange={setCategoryFilter}
            options={categoryOptions}
            placeholder="Filter by category"
          />
          <Select
            value={rarityFilter}
            onChange={setRarityFilter}
            options={rarityOptions}
            placeholder="Filter by rarity"
          />
        </div>
      </div>

      {/* Items Table */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
        {isLoading ? (
          <LoadingState message="Loading items..." />
        ) : filteredItems.length === 0 ? (
          <EmptyState
            title="No items found"
            message={
              hasActiveFilters
                ? 'No items match your current filters. Try adjusting your search criteria.'
                : 'Get started by adding your first item to the database.'
            }
            actionButton={
              showAddFirstItemAction ? (
                <Button
                  onClick={handleAddItem}
                  className="flex items-center gap-2"
                >
                  <PlusIcon className="h-4 w-4" />
                  Add First Item
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="p-6">
            <ItemsTable
              items={filteredItems}
              onEdit={handleEditItem}
              onDelete={handleDeleteItem}
              isLoading={isLoading}
            />
          </div>
        )}
      </div>

      {/* Add Item Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={handleCloseModals}
        title="Add New Item"
        size="lg"
      >
        <ItemForm
          onSubmit={handleCreateSubmit}
          onCancel={handleCloseModals}
          isLoading={createItemMutation.isPending}
          mode="create"
        />
      </Modal>

      {/* Edit Item Modal */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={handleCloseModals}
        title="Edit Item"
        size="lg"
      >
        {selectedItem && (
          <ItemForm
            item={selectedItem}
            onSubmit={handleUpdateSubmit}
            onCancel={handleCloseModals}
            isLoading={updateItemMutation.isPending}
            mode="edit"
          />
        )}
      </Modal>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={isDeleteDialogOpen}
        onClose={handleCloseModals}
        onConfirm={handleDeleteConfirm}
        title="Delete Item"
        message={
          <div>
            <p>Are you sure you want to delete "{selectedItem?.name}"?</p>
            <p className="text-sm text-gray-500 mt-2">
              This action cannot be undone and will remove all associated price
              data.
            </p>
          </div>
        }
        confirmText="Delete Item"
        type="danger"
        isLoading={deleteItemMutation.isPending}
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
