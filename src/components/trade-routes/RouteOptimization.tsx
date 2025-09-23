import React, { useState } from 'react'
import { Card, Button, Input, Select } from '../ui'
import { Modal } from '../ui/Modal'
import {
  CogIcon,
  ChartBarIcon,
  ClockIcon,
  CurrencyDollarIcon,
  TruckIcon as _TruckIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
} from '@heroicons/react/24/outline'

export interface OptimizationParameters {
  priority: 'profit' | 'efficiency' | 'speed' | 'safety'
  riskTolerance: 'low' | 'medium' | 'high'
  timeConstraints: {
    maxTravelTime: number | null
    preferShortRoutes: boolean
  }
  cargoConstraints: {
    maxCargoCapacity: number | null
    reserveSpace: number
  }
  economicConstraints: {
    minProfitMargin: number | null
    maxInvestment: number | null
  }
  systemPreferences: {
    avoidOutlawSystems: boolean
    maxConflictLevel: number | null
    preferredEconomyTypes: string[]
    blacklistedSystems: string[]
  }
  routeComplexity: {
    maxHops: number
    allowBacktracking: boolean
    preferDirectRoutes: boolean
  }
  realTimeFactors: {
    considerPriceAge: boolean
    maxPriceAgeHours: number
    adjustForVolatility: boolean
  }
}

interface RouteOptimizationProps {
  parameters: OptimizationParameters
  onParametersChange: (_parameters: OptimizationParameters) => void
  onOptimize: () => void
  onSavePreset: (_name: string, _parameters: OptimizationParameters) => void
  onLoadPreset: (_parameters: OptimizationParameters) => void
  presets: Array<{ name: string; parameters: OptimizationParameters }>
  isOptimizing?: boolean
}

interface OptimizationPresetModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (_name: string) => void
}

const PRIORITY_OPTIONS = [
  { value: 'profit', label: 'Maximum Profit', icon: CurrencyDollarIcon },
  { value: 'efficiency', label: 'Best Efficiency', icon: ChartBarIcon },
  { value: 'speed', label: 'Fastest Routes', icon: ClockIcon },
  { value: 'safety', label: 'Safest Routes', icon: ExclamationTriangleIcon },
]

const RISK_TOLERANCE_OPTIONS = [
  {
    value: 'low',
    label: 'Conservative',
    description: 'Avoid high-risk systems',
  },
  {
    value: 'medium',
    label: 'Balanced',
    description: 'Accept moderate risks for better profits',
  },
  {
    value: 'high',
    label: 'Aggressive',
    description: 'Take high risks for maximum profits',
  },
]

const ECONOMY_TYPES = [
  { value: 'manufacturing', label: 'Manufacturing' },
  { value: 'trading', label: 'Trading' },
  { value: 'mining', label: 'Mining' },
  { value: 'technology', label: 'Technology' },
  { value: 'scientific', label: 'Scientific' },
  { value: 'power_generation', label: 'Power Generation' },
  { value: 'commercial', label: 'Commercial' },
]

function OptimizationPresetModal({
  isOpen,
  onClose,
  onSave,
}: OptimizationPresetModalProps) {
  const [presetName, setPresetName] = useState('')

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    if (presetName.trim()) {
      onSave(presetName.trim())
      setPresetName('')
      onClose()
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Save Optimization Preset">
      <form onSubmit={handleSave} className="space-y-4">
        <Input
          label="Preset Name"
          value={presetName}
          onChange={e => setPresetName(e.target.value)}
          placeholder="e.g., High-Profit Manufacturing Routes"
          required
        />

        <div className="flex justify-end space-x-3">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">Save Preset</Button>
        </div>
      </form>
    </Modal>
  )
}

export function RouteOptimization({
  parameters,
  onParametersChange,
  onOptimize,
  onSavePreset,
  onLoadPreset,
  presets,
  isOptimizing = false,
}: RouteOptimizationProps) {
  const [showPresetModal, setShowPresetModal] = useState(false)
  const [selectedPreset, setSelectedPreset] = useState('')

  const updateParameter = <K extends keyof OptimizationParameters>(
    section: K,
    updates: Partial<OptimizationParameters[K]>
  ) => {
    onParametersChange({
      ...parameters,
      [section]: {
        ...parameters[section],
        ...updates,
      },
    })
  }

  const updateRootParameter = <K extends keyof OptimizationParameters>(
    key: K,
    value: OptimizationParameters[K]
  ) => {
    onParametersChange({
      ...parameters,
      [key]: value,
    })
  }

  const handleLoadPreset = (presetName: string) => {
    const preset = presets.find(p => p.name === presetName)
    if (preset) {
      onLoadPreset(preset.parameters)
    }
    setSelectedPreset('')
  }

  const handleSavePreset = (name: string) => {
    onSavePreset(name, parameters)
  }

  return (
    <div className="space-y-6">
      {/* Header with Presets */}
      <Card className="p-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <CogIcon className="h-5 w-5" />
            <h3 className="text-lg font-semibold">
              Route Optimization Parameters
            </h3>
          </div>

          <div className="flex space-x-2">
            <Select
              options={[
                { value: '', label: 'Load Preset...' },
                ...presets.map(p => ({ value: p.name, label: p.name })),
              ]}
              value={selectedPreset}
              onChange={e => {
                if (e.target.value) {
                  handleLoadPreset(e.target.value)
                }
              }}
              className="w-48"
            />
            <Button variant="outline" onClick={() => setShowPresetModal(true)}>
              Save Preset
            </Button>
          </div>
        </div>

        {/* Priority Selection */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {PRIORITY_OPTIONS.map(option => (
            <div
              key={option.value}
              className={`border rounded-lg p-3 cursor-pointer transition-colors ${
                parameters.priority === option.value
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                  : 'border-gray-200 dark:border-gray-600 hover:border-gray-300'
              }`}
              onClick={() =>
                updateRootParameter(
                  'priority',
                  option.value as OptimizationParameters['priority']
                )
              }
            >
              <div className="flex items-center space-x-2">
                <option.icon className="h-5 w-5" />
                <span className="font-medium">{option.label}</span>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Risk & Safety */}
      <Card className="p-4">
        <h4 className="font-medium mb-4">Risk & Safety Preferences</h4>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">
              Risk Tolerance
            </label>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {RISK_TOLERANCE_OPTIONS.map(option => (
                <div
                  key={option.value}
                  className={`border rounded-lg p-3 cursor-pointer transition-colors ${
                    parameters.riskTolerance === option.value
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                      : 'border-gray-200 dark:border-gray-600 hover:border-gray-300'
                  }`}
                  onClick={() =>
                    updateRootParameter(
                      'riskTolerance',
                      option.value as OptimizationParameters['riskTolerance']
                    )
                  }
                >
                  <div className="font-medium">{option.label}</div>
                  <div className="text-sm text-gray-500">
                    {option.description}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center">
              <input
                type="checkbox"
                checked={parameters.systemPreferences.avoidOutlawSystems}
                onChange={e =>
                  updateParameter('systemPreferences', {
                    avoidOutlawSystems: e.target.checked,
                  })
                }
                className="mr-2"
              />
              <span>Avoid Outlaw Systems</span>
            </div>

            <Input
              type="number"
              label="Max Conflict Level (0-3)"
              value={
                parameters.systemPreferences.maxConflictLevel?.toString() || ''
              }
              onChange={e =>
                updateParameter('systemPreferences', {
                  maxConflictLevel: e.target.value
                    ? Number(e.target.value)
                    : null,
                })
              }
              min="0"
              max="3"
            />
          </div>
        </div>
      </Card>

      {/* Time & Distance Constraints */}
      <Card className="p-4">
        <h4 className="font-medium mb-4">Time & Distance Constraints</h4>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            type="number"
            label="Max Travel Time (minutes)"
            value={parameters.timeConstraints.maxTravelTime?.toString() || ''}
            onChange={e =>
              updateParameter('timeConstraints', {
                maxTravelTime: e.target.value ? Number(e.target.value) : null,
              })
            }
            placeholder="No limit"
            min="1"
          />

          <Input
            type="number"
            label="Max Hops"
            value={parameters.routeComplexity.maxHops.toString()}
            onChange={e =>
              updateParameter('routeComplexity', {
                maxHops: Number(e.target.value),
              })
            }
            min="1"
            max="5"
          />
        </div>

        <div className="mt-4 space-y-2">
          <div className="flex items-center">
            <input
              type="checkbox"
              checked={parameters.timeConstraints.preferShortRoutes}
              onChange={e =>
                updateParameter('timeConstraints', {
                  preferShortRoutes: e.target.checked,
                })
              }
              className="mr-2"
            />
            <span>Prefer Short Routes</span>
          </div>

          <div className="flex items-center">
            <input
              type="checkbox"
              checked={parameters.routeComplexity.preferDirectRoutes}
              onChange={e =>
                updateParameter('routeComplexity', {
                  preferDirectRoutes: e.target.checked,
                })
              }
              className="mr-2"
            />
            <span>Prefer Direct Routes</span>
          </div>

          <div className="flex items-center">
            <input
              type="checkbox"
              checked={parameters.routeComplexity.allowBacktracking}
              onChange={e =>
                updateParameter('routeComplexity', {
                  allowBacktracking: e.target.checked,
                })
              }
              className="mr-2"
            />
            <span>Allow Backtracking</span>
          </div>
        </div>
      </Card>

      {/* Economic Constraints */}
      <Card className="p-4">
        <h4 className="font-medium mb-4">Economic Constraints</h4>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Input
            type="number"
            label="Min Profit Margin (%)"
            value={
              parameters.economicConstraints.minProfitMargin?.toString() || ''
            }
            onChange={e =>
              updateParameter('economicConstraints', {
                minProfitMargin: e.target.value ? Number(e.target.value) : null,
              })
            }
            placeholder="No minimum"
            min="0"
            max="100"
          />

          <Input
            type="number"
            label="Max Investment (units)"
            value={
              parameters.economicConstraints.maxInvestment?.toString() || ''
            }
            onChange={e =>
              updateParameter('economicConstraints', {
                maxInvestment: e.target.value ? Number(e.target.value) : null,
              })
            }
            placeholder="No limit"
            min="1"
          />

          <Input
            type="number"
            label="Max Cargo Capacity"
            value={
              parameters.cargoConstraints.maxCargoCapacity?.toString() || ''
            }
            onChange={e =>
              updateParameter('cargoConstraints', {
                maxCargoCapacity: e.target.value
                  ? Number(e.target.value)
                  : null,
              })
            }
            placeholder="No limit"
            min="1"
          />
        </div>

        <div className="mt-4">
          <Input
            type="number"
            label="Reserve Cargo Space"
            value={parameters.cargoConstraints.reserveSpace.toString()}
            onChange={e =>
              updateParameter('cargoConstraints', {
                reserveSpace: Number(e.target.value),
              })
            }
            min="0"
            helperText="Cargo slots to keep free for other items"
          />
        </div>
      </Card>

      {/* System Preferences */}
      <Card className="p-4">
        <h4 className="font-medium mb-4">System Preferences</h4>

        <div>
          <label className="block text-sm font-medium mb-2">
            Preferred Economy Types
          </label>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
            {ECONOMY_TYPES.map(economy => (
              <div key={economy.value} className="flex items-center">
                <input
                  type="checkbox"
                  checked={parameters.systemPreferences.preferredEconomyTypes.includes(
                    economy.value
                  )}
                  onChange={e => {
                    const current =
                      parameters.systemPreferences.preferredEconomyTypes
                    const updated = e.target.checked
                      ? [...current, economy.value]
                      : current.filter(type => type !== economy.value)
                    updateParameter('systemPreferences', {
                      preferredEconomyTypes: updated,
                    })
                  }}
                  className="mr-2"
                />
                <span className="text-sm">{economy.label}</span>
              </div>
            ))}
          </div>
        </div>
      </Card>

      {/* Real-Time Factors */}
      <Card className="p-4">
        <h4 className="font-medium mb-4">Real-Time Factors</h4>

        <div className="space-y-4">
          <div className="flex items-center">
            <input
              type="checkbox"
              checked={parameters.realTimeFactors.considerPriceAge}
              onChange={e =>
                updateParameter('realTimeFactors', {
                  considerPriceAge: e.target.checked,
                })
              }
              className="mr-2"
            />
            <span>Consider Price Data Age</span>
            <InformationCircleIcon
              className="h-4 w-4 ml-2 text-gray-400"
              title="Prioritize recently updated prices"
            />
          </div>

          {parameters.realTimeFactors.considerPriceAge && (
            <Input
              type="number"
              label="Max Price Age (hours)"
              value={parameters.realTimeFactors.maxPriceAgeHours.toString()}
              onChange={e =>
                updateParameter('realTimeFactors', {
                  maxPriceAgeHours: Number(e.target.value),
                })
              }
              min="1"
              max="168"
              className="ml-6"
            />
          )}

          <div className="flex items-center">
            <input
              type="checkbox"
              checked={parameters.realTimeFactors.adjustForVolatility}
              onChange={e =>
                updateParameter('realTimeFactors', {
                  adjustForVolatility: e.target.checked,
                })
              }
              className="mr-2"
            />
            <span>Adjust for Market Volatility</span>
            <InformationCircleIcon
              className="h-4 w-4 ml-2 text-gray-400"
              title="Factor in price stability when calculating routes"
            />
          </div>
        </div>
      </Card>

      {/* Optimize Button */}
      <div className="flex justify-center">
        <Button
          onClick={onOptimize}
          loading={isOptimizing}
          size="lg"
          className="px-8"
        >
          <ChartBarIcon className="h-5 w-5 mr-2" />
          Optimize Routes
        </Button>
      </div>

      <OptimizationPresetModal
        isOpen={showPresetModal}
        onClose={() => setShowPresetModal(false)}
        onSave={handleSavePreset}
      />
    </div>
  )
}
