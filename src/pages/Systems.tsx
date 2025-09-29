import { useMemo, useState } from 'react'
import {
  useSystems,
  useCreateSystem,
  useUpdateSystem,
  useDeleteSystem,
} from '../api/systems'
import {
  System,
  CreateSystemRequest,
  UpdateSystemRequest,
  EconomyType,
  ECONOMY_TYPES,
} from '../types/system'
import { SystemsTable } from '../components/tables/SystemsTable'
import { SystemForm } from '../components/forms/SystemForm'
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

export default function Systems() {
  const [searchTerm, setSearchTerm] = useState('')
  const [economyTypeFilter, setEconomyTypeFilter] = useState<string>('')
  const [galaxyFilter, setGalaxyFilter] = useState<string>('')
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [selectedSystem, setSelectedSystem] = useState<System | null>(null)
  const [toastMessage, setToastMessage] = useState<{
    type: 'success' | 'error'
    message: string
  } | null>(null)

  // Build query parameters
  const resolveEconomyFilter = (value: string): string | undefined => {
    if (!value) return undefined
    return ECONOMY_TYPES[value as EconomyType] as string | undefined
  }

  const resolvedEconomyFilter = resolveEconomyFilter(economyTypeFilter)

  const queryParams = {
    ...(searchTerm && { search: searchTerm }),
    ...(resolvedEconomyFilter && { economyType: resolvedEconomyFilter }),
    ...(galaxyFilter && { galaxy: galaxyFilter }),
  }

  // API hooks
  const {
    data: systems = [],
    isLoading,
    error,
    refetch,
  } = useSystems(queryParams)
  const createSystemMutation = useCreateSystem()
  const updateSystemMutation = useUpdateSystem()
  const deleteSystemMutation = useDeleteSystem()

  const filteredSystems = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase()
    const resolvedEconomyLower = resolvedEconomyFilter?.toLowerCase()

    const stringifyCoordinates = (
      coordinates: System['coordinates']
    ): string => {
      if (!coordinates) return ''
      if (typeof coordinates === 'string') return coordinates
      return (
        coordinates.portal ||
        coordinates.signalBooster ||
        (coordinates.galactic
          ? `${coordinates.galactic.x}, ${coordinates.galactic.y}, ${coordinates.galactic.z}`
          : '') ||
        ''
      )
    }

    return systems.filter(system => {
      const matchesSearch = normalizedSearch
        ? system.name.toLowerCase().includes(normalizedSearch) ||
          system.galaxy.toLowerCase().includes(normalizedSearch) ||
          stringifyCoordinates(system.coordinates)
            .toLowerCase()
            .includes(normalizedSearch) ||
          system.economy?.type?.toLowerCase().includes(normalizedSearch)
        : true

      const matchesEconomy = resolvedEconomyLower
        ? system.economy?.type?.toLowerCase() === resolvedEconomyLower
        : true

      const matchesGalaxy = galaxyFilter
        ? system.galaxy.toLowerCase() === galaxyFilter.toLowerCase()
        : true

      return matchesSearch && matchesEconomy && matchesGalaxy
    })
  }, [systems, searchTerm, resolvedEconomyFilter, galaxyFilter])

  const hasActiveFilters = Boolean(
    searchTerm || economyTypeFilter || galaxyFilter
  )
  const showAddFirstSystemAction = systems.length === 0

  // Get unique galaxies from existing systems for filter
  const uniqueGalaxies = Array.from(
    new Set(systems.map(system => system.galaxy))
  ).sort()

  // Handlers
  const handleAddSystem = () => {
    setSelectedSystem(null)
    setIsAddModalOpen(true)
  }

  const handleEditSystem = (system: System) => {
    setSelectedSystem(system)
    setIsEditModalOpen(true)
  }

  const handleDeleteSystem = (system: System) => {
    setSelectedSystem(system)
    setIsDeleteDialogOpen(true)
  }

  const handleCreateSubmit = async (data: CreateSystemRequest) => {
    try {
      await createSystemMutation.mutateAsync(data)
      setIsAddModalOpen(false)
      setToastMessage({
        type: 'success',
        message: 'System created successfully',
      })
      refetch()
    } catch (error) {
      setToastMessage({ type: 'error', message: 'Failed to create system' })
    }
  }

  const handleUpdateSubmit = async (data: UpdateSystemRequest) => {
    if (!selectedSystem) return
    try {
      await updateSystemMutation.mutateAsync({ id: selectedSystem.id, data })
      setIsEditModalOpen(false)
      setSelectedSystem(null)
      setToastMessage({
        type: 'success',
        message: 'System updated successfully',
      })
      refetch()
    } catch (error) {
      setToastMessage({ type: 'error', message: 'Failed to update system' })
    }
  }

  const handleDeleteConfirm = async () => {
    if (!selectedSystem) return
    try {
      await deleteSystemMutation.mutateAsync(selectedSystem.id)
      setIsDeleteDialogOpen(false)
      setSelectedSystem(null)
      setToastMessage({
        type: 'success',
        message: 'System deleted successfully',
      })
      refetch()
    } catch (error) {
      setToastMessage({ type: 'error', message: 'Failed to delete system' })
    }
  }

  const handleCloseModals = () => {
    setIsAddModalOpen(false)
    setIsEditModalOpen(false)
    setIsDeleteDialogOpen(false)
    setSelectedSystem(null)
  }

  // Filter options
  const economyTypeOptions = [
    { value: '', label: 'All Economy Types' },
    ...Object.entries(ECONOMY_TYPES).map(([value, label]) => ({
      value,
      label,
    })),
  ]

  const galaxyOptions = [
    { value: '', label: 'All Galaxies' },
    ...uniqueGalaxies.map(galaxy => ({
      value: galaxy,
      label: galaxy,
    })),
  ]

  if (error) {
    return (
      <div className="p-6">
        <ErrorState
          title="Failed to load systems"
          message="There was an error loading the systems. Please try again."
          onRetry={refetch}
        />
      </div>
    )
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Systems Management
        </h1>
        <div className="flex items-center gap-3">
          <ImportExportControls dataType="systems" onImportComplete={refetch} />
          <Button onClick={handleAddSystem} className="flex items-center gap-2">
            <PlusIcon className="h-4 w-4" />
            Add System
          </Button>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <SearchBar
            placeholder="Search systems..."
            value={searchTerm}
            onChange={setSearchTerm}
          />
          <Select
            value={economyTypeFilter}
            onChange={setEconomyTypeFilter}
            options={economyTypeOptions}
            placeholder="Filter by economy type"
          />
          <Select
            value={galaxyFilter}
            onChange={setGalaxyFilter}
            options={galaxyOptions}
            placeholder="Filter by galaxy"
          />
        </div>
      </div>

      {/* Systems Table */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
        {isLoading ? (
          <LoadingState message="Loading systems..." />
        ) : filteredSystems.length === 0 ? (
          <EmptyState
            title="No systems found"
            message={
              hasActiveFilters
                ? 'No systems match your current filters. Try adjusting your search criteria.'
                : 'Get started by adding your first system to the database.'
            }
            actionButton={
              showAddFirstSystemAction ? (
                <Button
                  onClick={handleAddSystem}
                  className="flex items-center gap-2"
                >
                  <PlusIcon className="h-4 w-4" />
                  Add First System
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="p-6">
            <SystemsTable
              systems={filteredSystems}
              onEdit={handleEditSystem}
              onDelete={handleDeleteSystem}
              isLoading={isLoading}
            />
          </div>
        )}
      </div>

      {/* Add System Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={handleCloseModals}
        title="Add New System"
        size="lg"
      >
        <SystemForm
          onSubmit={handleCreateSubmit}
          onCancel={handleCloseModals}
          isLoading={createSystemMutation.isPending}
          mode="create"
        />
      </Modal>

      {/* Edit System Modal */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={handleCloseModals}
        title="Edit System"
        size="lg"
      >
        {selectedSystem && (
          <SystemForm
            system={selectedSystem}
            onSubmit={handleUpdateSubmit}
            onCancel={handleCloseModals}
            isLoading={updateSystemMutation.isPending}
            mode="edit"
          />
        )}
      </Modal>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={isDeleteDialogOpen}
        onClose={handleCloseModals}
        onConfirm={handleDeleteConfirm}
        title="Delete System"
        message={
          <div>
            <p>Are you sure you want to delete "{selectedSystem?.name}"?</p>
            <p className="text-sm text-gray-500 mt-2">
              This action cannot be undone and will remove all associated price
              data.
            </p>
          </div>
        }
        confirmText="Delete System"
        type="danger"
        isLoading={deleteSystemMutation.isPending}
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
