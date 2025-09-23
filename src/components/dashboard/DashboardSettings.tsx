import React from 'react'
import {
  Settings,
  Layout,
  RefreshCw,
  Eye,
  EyeOff,
  ChevronUp,
  ChevronDown,
} from 'lucide-react'
import { Card, Button, Modal, ModalHeader, ModalBody, ModalFooter } from '../ui'

interface DashboardSection {
  id: string
  title: string
  enabled: boolean
  order: number
}

interface DashboardSettingsProps {
  isOpen: boolean
  onClose: () => void
}

const DEFAULT_SECTIONS: DashboardSection[] = [
  {
    id: 'profit-opportunities',
    title: 'Profit Opportunities',
    enabled: true,
    order: 1,
  },
  { id: 'market-trends', title: 'Market Trends', enabled: true, order: 2 },
  {
    id: 'price-history',
    title: 'Price History Chart',
    enabled: true,
    order: 3,
  },
  {
    id: 'price-comparison',
    title: 'Price Comparison Table',
    enabled: true,
    order: 4,
  },
  {
    id: 'system-overview',
    title: 'System Economy Overview',
    enabled: true,
    order: 5,
  },
]

export function DashboardSettings({ isOpen, onClose }: DashboardSettingsProps) {
  const [sections, setSections] =
    React.useState<DashboardSection[]>(DEFAULT_SECTIONS)
  const [refreshInterval, setRefreshInterval] = React.useState(30)
  const [autoRefresh, setAutoRefresh] = React.useState(true)

  const toggleSection = (id: string) => {
    setSections(prev =>
      prev.map(section =>
        section.id === id ? { ...section, enabled: !section.enabled } : section
      )
    )
  }

  const moveSectionUp = (id: string) => {
    setSections(prev => {
      const index = prev.findIndex(s => s.id === id)
      if (index <= 0) return prev

      const newSections = [...prev]
      const temp = newSections[index]
      newSections[index] = newSections[index - 1]
      newSections[index - 1] = temp

      return newSections.map((section, i) => ({ ...section, order: i + 1 }))
    })
  }

  const moveSectionDown = (id: string) => {
    setSections(prev => {
      const index = prev.findIndex(s => s.id === id)
      if (index >= prev.length - 1) return prev

      const newSections = [...prev]
      const temp = newSections[index]
      newSections[index] = newSections[index + 1]
      newSections[index + 1] = temp

      return newSections.map((section, i) => ({ ...section, order: i + 1 }))
    })
  }

  const handleSave = () => {
    // In a real app, this would save to localStorage or user preferences API
    // console.log('Dashboard settings saved:', { sections, refreshInterval, autoRefresh });
    onClose()
  }

  const handleReset = () => {
    setSections(DEFAULT_SECTIONS)
    setRefreshInterval(30)
    setAutoRefresh(true)
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg">
      <ModalHeader>
        <div className="flex items-center gap-2">
          <Settings className="h-5 w-5" />
          Dashboard Settings
        </div>
      </ModalHeader>

      <ModalBody className="space-y-6">
        {/* Auto-refresh Settings */}
        <Card className="p-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <RefreshCw className="h-5 w-5" />
            Auto-refresh Settings
          </h3>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium text-gray-900 dark:text-white">
                  Enable Auto-refresh
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-300">
                  Automatically update data at regular intervals
                </div>
              </div>
              <button
                onClick={() => setAutoRefresh(!autoRefresh)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                  autoRefresh ? 'bg-blue-600' : 'bg-gray-200'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    autoRefresh ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {autoRefresh && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Refresh Interval (seconds)
                </label>
                <select
                  value={refreshInterval}
                  onChange={e => setRefreshInterval(Number(e.target.value))}
                  className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                >
                  <option value={15}>15 seconds</option>
                  <option value={30}>30 seconds</option>
                  <option value={60}>1 minute</option>
                  <option value={300}>5 minutes</option>
                  <option value={600}>10 minutes</option>
                </select>
              </div>
            )}
          </div>
        </Card>

        {/* Section Layout */}
        <Card className="p-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <Layout className="h-5 w-5" />
            Dashboard Layout
          </h3>

          <div className="space-y-2">
            {sections.map((section, index) => (
              <div
                key={section.id}
                className={`flex items-center justify-between p-3 rounded-lg border transition-colors ${
                  section.enabled
                    ? 'bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:border-blue-700'
                    : 'bg-gray-50 border-gray-200 dark:bg-gray-800 dark:border-gray-600'
                }`}
              >
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => toggleSection(section.id)}
                    className={`p-1 rounded ${
                      section.enabled
                        ? 'text-blue-600 hover:bg-blue-100'
                        : 'text-gray-400 hover:bg-gray-200'
                    }`}
                  >
                    {section.enabled ? (
                      <Eye className="h-4 w-4" />
                    ) : (
                      <EyeOff className="h-4 w-4" />
                    )}
                  </button>

                  <span
                    className={`font-medium ${
                      section.enabled
                        ? 'text-gray-900 dark:text-white'
                        : 'text-gray-500 dark:text-gray-400'
                    }`}
                  >
                    {section.title}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => moveSectionUp(section.id)}
                    disabled={index === 0}
                    className="p-1 rounded hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronUp className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => moveSectionDown(section.id)}
                    disabled={index === sections.length - 1}
                    className="p-1 rounded hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronDown className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 p-3 bg-gray-100 dark:bg-gray-800 rounded-lg">
            <p className="text-sm text-gray-600 dark:text-gray-300">
              <strong>Tip:</strong> Use the eye icon to show/hide sections and
              the arrows to reorder them. Disabled sections won't load data,
              improving performance.
            </p>
          </div>
        </Card>
      </ModalBody>

      <ModalFooter>
        <div className="flex items-center justify-between w-full">
          <Button variant="outline" onClick={handleReset}>
            Reset to Defaults
          </Button>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={handleSave}>Save Changes</Button>
          </div>
        </div>
      </ModalFooter>
    </Modal>
  )
}
