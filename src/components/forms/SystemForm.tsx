import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Input,
  Select,
  TextArea,
  Button,
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from '../ui'
import {
  System,
  CreateSystemRequest,
  UpdateSystemRequest,
  EconomyType,
  ConflictLevel,
  ECONOMY_TYPES,
  CONFLICT_LEVELS,
} from '../../types/system'
import { validateSystemName, validateCoordinates } from '../../utils/validators'

const systemSchema = z.object({
  name: z
    .string()
    .min(1, 'System name is required')
    .max(100, 'System name must be less than 100 characters')
    .refine(val => validateSystemName(val) === null, {
      message: 'Invalid system name',
    }),
  coordinates: z
    .string()
    .optional()
    .refine(val => !val || validateCoordinates(val) === null, {
      message:
        'Invalid coordinate format. Expected format: 0123:0456:0789:0012',
    }),
  economyType: z.enum(
    Object.keys(ECONOMY_TYPES) as [EconomyType, ...EconomyType[]],
    {
      errorMap: () => ({ message: 'Please select a valid economy type' }),
    }
  ),
  conflictLevel: z.enum(
    Object.keys(CONFLICT_LEVELS) as [ConflictLevel, ...ConflictLevel[]],
    {
      errorMap: () => ({ message: 'Please select a valid conflict level' }),
    }
  ),
  galaxy: z
    .string()
    .min(1, 'Galaxy name is required')
    .max(100, 'Galaxy name must be less than 100 characters'),
  description: z
    .string()
    .max(500, 'Description must be less than 500 characters')
    .optional(),
})

const ECONOMY_STRENGTH_DEFAULT = 2

const CONFLICT_LEVEL_NUMERIC_MAP: Record<
  Exclude<ConflictLevel, 'unknown'>,
  number
> = {
  peaceful: 0,
  low: 1,
  medium: 2,
  high: 3,
  aggressive: 3,
}

type SystemFormData = z.infer<typeof systemSchema>

interface SystemFormProps {
  system?: System
  onSubmit: (data: CreateSystemRequest | UpdateSystemRequest) => Promise<void>
  onCancel?: () => void
  isLoading?: boolean
  mode?: 'create' | 'edit'
}

const resolveEconomyTypeValue = (system?: System): EconomyType => {
  const economyType = system?.economy?.type
  if (!economyType) return 'unknown'

  const entry = (Object.entries(ECONOMY_TYPES) as [EconomyType, string][]).find(
    ([, label]) => label.toLowerCase() === economyType.toLowerCase()
  )

  return entry ? entry[0] : 'unknown'
}

const resolveConflictLevelValue = (system?: System): ConflictLevel => {
  const level = system?.conflict?.level
  if (level === null || level === undefined || level < 0) return 'unknown'
  if (level === 0) return 'peaceful'
  if (level === 1) return 'low'
  if (level === 2) return 'medium'
  if (level === 3) return 'high'
  if (system?.conflict?.name?.toLowerCase().includes('aggressive'))
    return 'aggressive'
  return 'unknown'
}

const extractCoordinateValue = (system?: System): string => {
  const coords = system?.coordinates
  if (!coords) return ''
  if (typeof coords === 'string') return coords
  return coords.portal || coords.signalBooster || ''
}

export function SystemForm({
  system,
  onSubmit,
  onCancel,
  isLoading = false,
  mode = 'create',
}: SystemFormProps) {
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    watch,
  } = useForm<SystemFormData>({
    resolver: zodResolver(systemSchema),
    defaultValues: {
      name: system?.name || '',
      coordinates: extractCoordinateValue(system),
      economyType: resolveEconomyTypeValue(system),
      conflictLevel: resolveConflictLevelValue(system),
      galaxy: system?.galaxy || 'Euclid',
      description: system?.description || '',
    },
  })

  const coordinatesValue = watch('coordinates') || ''

  const economyTypeOptions = Object.entries(ECONOMY_TYPES).map(
    ([key, label]) => ({
      value: key,
      label: label,
    })
  )

  const conflictLevelOptions = Object.entries(CONFLICT_LEVELS).map(
    ([key, label]) => ({
      value: key,
      label: label,
    })
  )

  const galaxyOptions = [
    { value: 'Euclid', label: 'Euclid' },
    { value: 'Hilbert Dimension', label: 'Hilbert Dimension' },
    { value: 'Calypso', label: 'Calypso' },
    { value: 'Hesperius Dimension', label: 'Hesperius Dimension' },
    { value: 'Hyades', label: 'Hyades' },
    { value: 'Ickjamatew', label: 'Ickjamatew' },
    { value: 'Budullangr', label: 'Budullangr' },
    { value: 'Kikolgallr', label: 'Kikolgallr' },
    { value: 'Eltiensleen', label: 'Eltiensleen' },
    { value: 'Eissentam', label: 'Eissentam' },
  ]

  const handleFormSubmit = async (data: SystemFormData) => {
    try {
      const apiEconomyType = ECONOMY_TYPES[data.economyType]
      const conflictLevelValue =
        data.conflictLevel === 'unknown'
          ? null
          : CONFLICT_LEVEL_NUMERIC_MAP[data.conflictLevel]

      const submitData: CreateSystemRequest | UpdateSystemRequest = {
        name: data.name,
        economyType: apiEconomyType,
        galaxy: data.galaxy,
        ...(data.description && { description: data.description }),
      }

      if (conflictLevelValue !== undefined) {
        submitData.conflictLevel = conflictLevelValue
      }

      if (data.coordinates) {
        submitData.coordinates = data.coordinates
      }

      if (mode === 'create') {
        submitData.economyStrength = ECONOMY_STRENGTH_DEFAULT
      }

      await onSubmit(submitData)
      if (mode === 'create') {
        reset()
      }
    } catch (error) {
      console.error('Failed to submit system form:', error)
    }
  }

  const formatCoordinateInput = (value: string) => {
    // Remove any non-hex characters and colons
    const cleanValue = value.replace(/[^0-9A-Fa-f:]/g, '')

    // Split by existing colons and remove empty parts
    const parts = cleanValue.split(':').filter(part => part.length > 0)

    // Take only the first 16 hex characters and group them into 4-character segments
    const hexChars = parts.join('').slice(0, 16)
    const segments = []

    for (let i = 0; i < hexChars.length; i += 4) {
      segments.push(hexChars.slice(i, i + 4))
    }

    return segments.join(':')
  }

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle>
          {mode === 'create'
            ? 'Add New System'
            : `Edit System: ${system?.name}`}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
          {/* System Name */}
          <Controller
            name="name"
            control={control}
            render={({ field }) => (
              <Input
                {...field}
                label="System Name *"
                placeholder="Enter system name"
                error={errors.name?.message || undefined}
                helperText="The display name for this system"
              />
            )}
          />

          {/* Coordinates */}
          <Controller
            name="coordinates"
            control={control}
            render={({ field: { onChange, value, ...field } }) => (
              <Input
                {...field}
                onChange={e => {
                  const formatted = formatCoordinateInput(e.target.value)
                  onChange(formatted.length > 0 ? formatted : undefined)
                }}
                value={value ?? ''}
                label="Coordinates"
                placeholder="0123:0456:0789:0012"
                error={errors.coordinates?.message || undefined}
                helperText="Optional portal coordinates in hex format (XXXX:XXXX:XXXX:XXXX)"
                maxLength={19} // 16 hex chars + 3 colons
              />
            )}
          />

          {/* Economy Type and Conflict Level Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Controller
              name="economyType"
              control={control}
              render={({ field }) => (
                <Select
                  {...field}
                  label="Economy Type *"
                  options={economyTypeOptions}
                  placeholder="Select economy type"
                  error={errors.economyType?.message || undefined}
                />
              )}
            />

            <Controller
              name="conflictLevel"
              control={control}
              render={({ field }) => (
                <Select
                  {...field}
                  label="Conflict Level *"
                  options={conflictLevelOptions}
                  placeholder="Select conflict level"
                  error={errors.conflictLevel?.message || undefined}
                />
              )}
            />
          </div>

          {/* Galaxy */}
          <Controller
            name="galaxy"
            control={control}
            render={({ field }) => (
              <Select
                {...field}
                label="Galaxy *"
                options={galaxyOptions}
                placeholder="Select galaxy"
                error={errors.galaxy?.message || undefined}
                helperText="The galaxy where this system is located"
              />
            )}
          />

          {/* Description */}
          <Controller
            name="description"
            control={control}
            render={({ field }) => (
              <TextArea
                {...field}
                label="Description"
                placeholder="Enter system description..."
                rows={3}
                error={errors.description?.message || undefined}
                helperText="Optional description of the system"
              />
            )}
          />

          {/* Coordinate Preview */}
          {coordinatesValue && coordinatesValue.length > 0 && (
            <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-md">
              <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Coordinate Preview:
              </p>
              <p className="font-mono text-lg text-blue-600 dark:text-blue-400">
                {coordinatesValue}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Use this in-game to navigate to the system via portal
              </p>
            </div>
          )}

          {/* Form Actions */}
          <div className="flex justify-end space-x-4 pt-4">
            {onCancel && (
              <Button
                type="button"
                variant="outline"
                onClick={onCancel}
                disabled={isSubmitting || isLoading}
              >
                Cancel
              </Button>
            )}
            <Button
              type="submit"
              loading={isSubmitting || isLoading}
              disabled={isSubmitting || isLoading}
            >
              {mode === 'create' ? 'Add System' : 'Update System'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
