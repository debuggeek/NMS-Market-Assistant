import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Input,
  Select,
  Button,
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from '../ui'
import {
  Price,
  CreatePriceRequest,
  UpdatePriceRequest,
  StationType,
  STATION_TYPES,
} from '../../types/price'
import { useItems } from '../../api/items'
import { useSystems } from '../../api/systems'
import { validatePrice } from '../../utils/validators'
import { useMemo } from 'react'
import type { System as SystemType } from '../../types/system'

const priceSchema = z
  .object({
    itemId: z.string().min(1, 'Please select an item'),
    systemId: z.string().min(1, 'Please select a system'),
    buyPrice: z.coerce
      .number()
      .min(0, 'Buy price cannot be negative')
      .max(1000000000, 'Buy price cannot exceed 1 billion')
      .optional()
      .refine(val => val === undefined || validatePrice(val) === null, {
        message: 'Invalid buy price',
      }),
    sellPrice: z.coerce
      .number()
      .min(0, 'Sell price cannot be negative')
      .max(1000000000, 'Sell price cannot exceed 1 billion')
      .optional()
      .refine(val => val === undefined || validatePrice(val) === null, {
        message: 'Invalid sell price',
      }),
    stationType: z.enum(
      Object.keys(STATION_TYPES) as [StationType, ...StationType[]],
      {
        errorMap: () => ({ message: 'Please select a valid station type' }),
      }
    ),
    verified: z.boolean().optional(),
    verifiedBy: z
      .string()
      .max(100, 'Verified by must be less than 100 characters')
      .optional(),
  })
  .refine(
    data => {
      return data.buyPrice !== undefined || data.sellPrice !== undefined
    },
    {
      message: 'At least one price (buy or sell) must be provided',
      path: ['buyPrice'],
    }
  )

type PriceFormData = z.infer<typeof priceSchema>

interface PriceFormProps {
  price?: Price
  onSubmit: (data: CreatePriceRequest | UpdatePriceRequest) => Promise<void>
  onCancel?: () => void
  isLoading?: boolean
  mode?: 'create' | 'edit'
  preselectedItemId?: string
  preselectedSystemId?: string
}

export function PriceForm({
  price,
  onSubmit,
  onCancel,
  isLoading = false,
  mode = 'create',
  preselectedItemId,
  preselectedSystemId,
}: PriceFormProps) {
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    watch,
  } = useForm<PriceFormData>({
    resolver: zodResolver(priceSchema),
    defaultValues: {
      itemId: price?.itemId || preselectedItemId || '',
      systemId: price?.systemId || preselectedSystemId || '',
      buyPrice: price?.buyPrice ?? '',
      sellPrice: price?.sellPrice ?? '',
      stationType: price?.stationType || 'space_station',
      verified: price?.verified || false,
      verifiedBy: price?.verifiedBy || '',
    },
  })

  const buyPrice = watch('buyPrice')
  const sellPrice = watch('sellPrice')

  // Fetch items and systems
  const { data: items = [], isLoading: itemsLoading } = useItems()
  const { data: systems = [], isLoading: systemsLoading } = useSystems()

  // Create options for dropdowns
  const itemOptions = useMemo(() => {
    return items.map(item => ({
      value: item.id,
      label: `${item.name} (${item.category})`,
    }))
  }, [items])

  const getSystemCoordinateLabel = (system: SystemType): string => {
    const coords = system.coordinates
    if (!coords) return ''
    if (typeof coords === 'string') return coords
    return coords.portal || coords.signalBooster || ''
  }

  const systemOptions = useMemo(() => {
    return systems.map(system => {
      const coordinateLabel = getSystemCoordinateLabel(system)
      return {
        value: system.id,
        label: coordinateLabel
          ? `${system.name} (${coordinateLabel})`
          : system.name,
      }
    })
  }, [systems])

  const stationTypeOptions = Object.entries(STATION_TYPES).map(
    ([key, label]) => ({
      value: key,
      label: label,
    })
  )

  // Calculate profit margin
  const profitMargin = useMemo(() => {
    if (buyPrice && sellPrice && buyPrice > 0 && sellPrice > 0) {
      const margin = ((sellPrice - buyPrice) / buyPrice) * 100
      return margin
    }
    return null
  }, [buyPrice, sellPrice])

  const handleFormSubmit = async (data: PriceFormData) => {
    try {
      const submitData: CreatePriceRequest | UpdatePriceRequest = {
        itemId: parseInt(data.itemId, 10),
        systemId: parseInt(data.systemId, 10),
        stationType: data.stationType,
        verified: data.verified,
        observedAt: new Date().toISOString(),
        ...(data.buyPrice !== undefined && { buyPrice: data.buyPrice }),
        ...(data.sellPrice !== undefined && { sellPrice: data.sellPrice }),
        ...(data.verifiedBy && { verifiedBy: data.verifiedBy }),
      }
      await onSubmit(submitData)
      if (mode === 'create') {
        reset()
      }
    } catch (error) {
      console.error('Failed to submit price form:', error)
    }
  }

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle>
          {mode === 'create' ? 'Add New Price Entry' : 'Edit Price Entry'}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
          {/* Item and System Selection */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Controller
              name="itemId"
              control={control}
              render={({ field }) => (
                <div>
                  <label className="text-sm font-medium leading-none text-gray-700 dark:text-gray-300 mb-2 block">
                    Item *
                  </label>
                  <Select
                    {...field}
                    options={itemOptions}
                    placeholder={
                      itemsLoading ? 'Loading items...' : 'Select item'
                    }
                    error={errors.itemId?.message || undefined}
                    disabled={
                      itemsLoading || (mode === 'edit' && !!preselectedItemId)
                    }
                  />
                  {!itemsLoading && itemOptions.length === 0 && (
                    <p className="text-sm text-gray-500 mt-1">
                      No items found. Add items first.
                    </p>
                  )}
                </div>
              )}
            />

            <Controller
              name="systemId"
              control={control}
              render={({ field }) => (
                <div>
                  <label className="text-sm font-medium leading-none text-gray-700 dark:text-gray-300 mb-2 block">
                    System *
                  </label>
                  <Select
                    {...field}
                    options={systemOptions}
                    placeholder={
                      systemsLoading ? 'Loading systems...' : 'Select system'
                    }
                    error={errors.systemId?.message || undefined}
                    disabled={
                      systemsLoading ||
                      (mode === 'edit' && !!preselectedSystemId)
                    }
                  />
                  {!systemsLoading && systemOptions.length === 0 && (
                    <p className="text-sm text-gray-500 mt-1">
                      No systems found. Add systems first.
                    </p>
                  )}
                </div>
              )}
            />
          </div>

          {/* Prices Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Controller
              name="buyPrice"
              control={control}
              render={({ field }) => (
                <Input
                  {...field}
                  type="number"
                  label="Buy Price"
                  placeholder="0"
                  min="0"
                  max="1000000000"
                  step="0.01"
                  error={errors.buyPrice?.message || undefined}
                  helperText="Price to buy from this location"
                />
              )}
            />

            <Controller
              name="sellPrice"
              control={control}
              render={({ field }) => (
                <Input
                  {...field}
                  type="number"
                  label="Sell Price"
                  placeholder="0"
                  min="0"
                  max="1000000000"
                  step="0.01"
                  error={errors.sellPrice?.message || undefined}
                  helperText="Price to sell at this location"
                />
              )}
            />
          </div>

          {/* Station Type */}
          <Controller
            name="stationType"
            control={control}
            render={({ field }) => (
              <Select
                {...field}
                label="Station Type *"
                options={stationTypeOptions}
                placeholder="Select station type"
                error={errors.stationType?.message || undefined}
                helperText="Type of trading location"
              />
            )}
          />

          {/* Verification Fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Controller
              name="verified"
              control={control}
              render={({ field }) => (
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="verified"
                    checked={field.value}
                    onChange={field.onChange}
                    className="rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-300 focus:ring focus:ring-blue-200 focus:ring-opacity-50"
                  />
                  <label
                    htmlFor="verified"
                    className="text-sm font-medium text-gray-700 dark:text-gray-300"
                  >
                    Verified Price
                  </label>
                </div>
              )}
            />

            <Controller
              name="verifiedBy"
              control={control}
              render={({ field }) => (
                <Input
                  {...field}
                  label="Verified By"
                  placeholder="Your username"
                  error={errors.verifiedBy?.message || undefined}
                  helperText="Who verified this price"
                />
              )}
            />
          </div>

          {/* Profit Calculation */}
          {profitMargin !== null && (
            <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-md">
              <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Profit Analysis:
              </h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-600 dark:text-gray-400">
                    Profit per unit:
                  </span>
                  <span
                    className={`ml-2 font-mono ${profitMargin > 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}
                  >
                    {sellPrice && buyPrice
                      ? (sellPrice - buyPrice).toFixed(2)
                      : '0'}
                  </span>
                </div>
                <div>
                  <span className="text-gray-600 dark:text-gray-400">
                    Profit margin:
                  </span>
                  <span
                    className={`ml-2 font-mono ${profitMargin > 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}
                  >
                    {profitMargin.toFixed(1)}%
                  </span>
                </div>
              </div>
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
              {mode === 'create' ? 'Add Price' : 'Update Price'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
