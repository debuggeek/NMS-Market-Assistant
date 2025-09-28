import { useForm, Controller, FieldError } from 'react-hook-form'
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
  Item,
  CreateItemRequest,
  UpdateItemRequest,
  ITEM_CATEGORIES,
  ITEM_RARITIES,
  getRarityKeyFromTier,
  type ItemRarityKey,
} from '../../types/item'
import {
  validateItemName,
  validateStackSize,
  validatePrice,
} from '../../utils/validators'

// Helper function to get error message string
const getErrorMessage = (
  error: FieldError | string | undefined
): string | undefined => {
  if (!error) return undefined
  if (typeof error === 'string') return error
  return error.message
}

const itemSchema = z.object({
  name: z
    .string()
    .min(1, 'Item name is required')
    .max(100, 'Item name must be less than 100 characters')
    .refine(val => validateItemName(val) === null, {
      message: 'Invalid item name',
    }),
  category: z.enum(ITEM_CATEGORIES as any, {
    errorMap: () => ({ message: 'Please select a valid category' }),
  }),
  rarity: z.enum(
    ITEM_RARITIES.map(r => r.key) as [ItemRarityKey, ...ItemRarityKey[]],
    {
      errorMap: () => ({ message: 'Please select a valid rarity' }),
    }
  ),
  baseValue: z.coerce
    .number()
    .min(0, 'Base value cannot be negative')
    .max(1000000000, 'Base value cannot exceed 1 billion')
    .refine(val => validatePrice(val) === null, {
      message: 'Invalid base value',
    }),
  stackSize: z.coerce
    .number()
    .int('Stack size must be a whole number')
    .min(1, 'Stack size must be at least 1')
    .max(9999, 'Stack size cannot exceed 9,999')
    .refine(val => validateStackSize(val) === null, {
      message: 'Invalid stack size',
    }),
  description: z
    .string()
    .max(500, 'Description must be less than 500 characters')
    .optional(),
  iconUrl: z.string().url('Must be a valid URL').optional().or(z.literal('')),
})

type ItemFormData = z.infer<typeof itemSchema>

interface ItemFormProps {
  item?: Item
  onSubmit: (data: CreateItemRequest | UpdateItemRequest) => Promise<void>
  onCancel?: () => void
  isLoading?: boolean
  mode?: 'create' | 'edit'
}

export function ItemForm({
  item,
  onSubmit,
  onCancel,
  isLoading = false,
  mode = 'create',
}: ItemFormProps) {
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<ItemFormData>({
    resolver: zodResolver(itemSchema),
    defaultValues: {
      name: item?.name || '',
      category: item?.category || ITEM_CATEGORIES[0],
      rarity: item
        ? getRarityKeyFromTier(item.rarityTier)
        : ITEM_RARITIES[0].key,
      baseValue: item?.baseValue ?? 0,
      stackSize: item?.stackSize || 1,
      description: item?.description || '',
      iconUrl: item?.iconUrl || '',
    },
  })

  const categoryOptions = ITEM_CATEGORIES.map(category => ({
    value: category,
    label: category,
  }))

  const rarityOptions = ITEM_RARITIES.map(rarity => ({
    value: rarity.key,
    label: rarity.label,
  }))

  const handleFormSubmit = async (data: ItemFormData) => {
    try {
      const submitData: CreateItemRequest | UpdateItemRequest = {
        name: data.name,
        category: data.category,
        rarity: data.rarity,
        baseValue: data.baseValue,
        stackSize: data.stackSize,
        ...(data.iconUrl && { iconUrl: data.iconUrl }),
        ...(data.description && { description: data.description }),
      }
      await onSubmit(submitData)
      if (mode === 'create') {
        reset()
      }
    } catch (error) {
      console.error('Failed to submit item form:', error)
    }
  }

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle>
          {mode === 'create' ? 'Add New Item' : `Edit Item: ${item?.name}`}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
          {/* Name Field */}
          <Controller
            name="name"
            control={control}
            render={({ field }) => (
              <Input
                {...field}
                label="Item Name *"
                placeholder="Enter item name"
                error={getErrorMessage(errors.name)}
                helperText="The display name for this item"
              />
            )}
          />

          {/* Category and Rarity Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Controller
              name="category"
              control={control}
              render={({ field }) => (
                <Select
                  {...field}
                  label="Category *"
                  options={categoryOptions}
                  placeholder="Select category"
                  error={getErrorMessage(errors.category)}
                />
              )}
            />

            <Controller
              name="rarity"
              control={control}
              render={({ field }) => (
                <Select
                  {...field}
                  label="Rarity *"
                  options={rarityOptions}
                  placeholder="Select rarity"
                  error={getErrorMessage(errors.rarity)}
                />
              )}
            />
          </div>

          {/* Stack Size and Average Price Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Controller
              name="stackSize"
              control={control}
              render={({ field }) => (
                <Input
                  {...field}
                  type="number"
                  label="Stack Size *"
                  placeholder="1"
                  min="1"
                  max="9999"
                  error={getErrorMessage(errors.stackSize)}
                  helperText="Maximum items per stack"
                />
              )}
            />

            <Controller
              name="baseValue"
              control={control}
              render={({ field }) => (
                <Input
                  {...field}
                  type="number"
                  label="Base Value *"
                  placeholder="0"
                  min="0"
                  max="1000000000"
                  error={getErrorMessage(errors.baseValue)}
                  helperText="Standard base value used for calculations"
                />
              )}
            />
          </div>

          {/* Icon URL */}
          <Controller
            name="iconUrl"
            control={control}
            render={({ field }) => (
              <Input
                {...field}
                type="url"
                label="Icon URL"
                placeholder="https://example.com/icon.png"
                error={getErrorMessage(errors.iconUrl)}
                helperText="Optional URL to item icon image"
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
                placeholder="Enter item description..."
                rows={3}
                error={getErrorMessage(errors.description)}
                helperText="Optional description of the item"
              />
            )}
          />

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
              {mode === 'create' ? 'Add Item' : 'Update Item'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
