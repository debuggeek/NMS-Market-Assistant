import React, { useState } from 'react'
import {
  SingleHopRoute,
  MultiHopRoute,
} from '../../server/services/TradeRouteService'
import { Card, Button, Input } from '../ui'
import { Modal } from '../ui/Modal'
import {
  CheckCircleIcon as _CheckCircleIcon,
  ClockIcon,
  PlayIcon,
  PauseIcon,
  StopIcon,
  ArrowRightIcon,
  CurrencyDollarIcon,
  TruckIcon,
  ExclamationTriangleIcon as _ExclamationTriangleIcon,
  DocumentTextIcon,
} from '@heroicons/react/24/outline'
import { CheckCircleIcon as CheckCircleIconSolid } from '@heroicons/react/24/solid'
import {
  formatNumber,
  formatDistance,
  formatDateTime,
} from '../../utils/formatters'

type Route = SingleHopRoute | MultiHopRoute

interface RouteExecutionStep {
  id: string
  type: 'buy' | 'sell' | 'travel'
  systemName: string
  itemName?: string
  price?: number
  quantity?: number
  distance?: number
  completed: boolean
  completedAt?: string
  notes?: string
}

interface RouteExecutionSession {
  id: string
  route: Route
  startedAt: string
  completedAt?: string
  status: 'active' | 'paused' | 'completed' | 'cancelled'
  steps: RouteExecutionStep[]
  totalProfit: number
  actualProfit?: number
  cargoCapacity: number
  currentStep: number
  notes: string[]
}

interface RouteExecutionProps {
  session: RouteExecutionSession | null
  onStartExecution: (_route: Route, _cargoCapacity: number) => void
  onPauseExecution: () => void
  onResumeExecution: () => void
  onStopExecution: () => void
  onCompleteStep: (
    _stepId: string,
    _actualData?: { quantity: number; price: number }
  ) => void
  onAddNote: (_note: string) => void
  onUpdateCargoCapacity: (_capacity: number) => void
}

interface ExecutionStartModalProps {
  isOpen: boolean
  onClose: () => void
  route: Route | null
  onStart: (_cargoCapacity: number) => void
}

function ExecutionStartModal({
  isOpen,
  onClose,
  route,
  onStart,
}: ExecutionStartModalProps) {
  const [cargoCapacity, setCargoCapacity] = useState('')

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault()
    const capacity = parseInt(cargoCapacity)
    if (capacity > 0) {
      onStart(capacity)
      setCargoCapacity('')
      onClose()
    }
  }

  if (!route) return null

  const isMultiHop = 'legs' in route
  const estimatedProfit =
    'totalProfit' in route ? route.totalProfit : route.totalProfit

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Start Route Execution">
      <form onSubmit={handleStart} className="space-y-4">
        <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
          <h4 className="font-medium mb-2">
            {isMultiHop
              ? `${(route as MultiHopRoute).legs.length}-Hop Route`
              : 'Single Hop Route'}
          </h4>
          <div className="space-y-2 text-sm">
            {isMultiHop ? (
              <>
                <div>
                  {(route as MultiHopRoute).legs[0].buySystem.name} → ... →
                  {
                    (route as MultiHopRoute).legs[
                      (route as MultiHopRoute).legs.length - 1
                    ].sellSystem.name
                  }
                </div>
                <div>
                  Total Distance:{' '}
                  {formatDistance(
                    'totalDistance' in route ? route.totalDistance : 0
                  )}
                </div>
              </>
            ) : (
              <>
                <div>
                  {(route as SingleHopRoute).buySystem.name} →{' '}
                  {(route as SingleHopRoute).sellSystem.name}
                </div>
                <div>Item: {(route as SingleHopRoute).item.name}</div>
                <div>
                  Distance: {formatDistance((route as SingleHopRoute).distance)}
                </div>
              </>
            )}
            <div className="font-semibold text-green-600">
              Estimated Profit: {formatNumber(estimatedProfit)} units
            </div>
          </div>
        </div>

        <Input
          type="number"
          label="Cargo Capacity"
          value={cargoCapacity}
          onChange={e => setCargoCapacity(e.target.value)}
          placeholder="e.g., 9999"
          min="1"
          required
          helperText="Enter your ship's cargo capacity to calculate actual quantities"
        />

        <div className="flex justify-end space-x-3">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">Start Execution</Button>
        </div>
      </form>
    </Modal>
  )
}

function ExecutionStepCard({
  step,
  onComplete,
  isActive,
  canExecute,
}: {
  step: RouteExecutionStep
  onComplete: (
    _stepId: string,
    _actualData?: { quantity: number; price: number }
  ) => void
  isActive: boolean
  canExecute: boolean
}) {
  const [showActualData, setShowActualData] = useState(false)
  const [actualPrice, setActualPrice] = useState('')
  const [actualQuantity, setActualQuantity] = useState('')

  const handleComplete = () => {
    if (step.type === 'travel') {
      onComplete(step.id)
    } else {
      setShowActualData(true)
    }
  }

  const handleSubmitActualData = (e: React.FormEvent) => {
    e.preventDefault()
    const quantity = parseInt(actualQuantity)
    const price = parseInt(actualPrice)

    if (quantity > 0 && price > 0) {
      onComplete(step.id, { quantity, price })
      setShowActualData(false)
      setActualPrice('')
      setActualQuantity('')
    }
  }

  const getStepIcon = () => {
    if (step.completed) {
      return <CheckCircleIconSolid className="h-5 w-5 text-green-500" />
    }

    switch (step.type) {
      case 'buy':
        return <TruckIcon className="h-5 w-5 text-blue-500" />
      case 'sell':
        return <CurrencyDollarIcon className="h-5 w-5 text-green-500" />
      case 'travel':
        return <ArrowRightIcon className="h-5 w-5 text-gray-500" />
      default:
        return <ClockIcon className="h-5 w-5 text-gray-400" />
    }
  }

  return (
    <>
      <Card
        className={`p-4 ${isActive ? 'ring-2 ring-blue-500' : ''} ${step.completed ? 'bg-green-50 dark:bg-green-900/10' : ''}`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            {getStepIcon()}
            <div>
              <div className="font-medium">
                {step.type === 'buy' && `Buy from ${step.systemName}`}
                {step.type === 'sell' && `Sell to ${step.systemName}`}
                {step.type === 'travel' && `Travel to ${step.systemName}`}
              </div>
              {step.itemName && (
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  {step.itemName}
                  {step.quantity && step.price && (
                    <span className="ml-2">
                      {formatNumber(step.quantity)} × {formatNumber(step.price)}{' '}
                      units
                    </span>
                  )}
                </div>
              )}
              {step.distance && (
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  Distance: {formatDistance(step.distance)}
                </div>
              )}
              {step.completedAt && (
                <div className="text-xs text-gray-500">
                  Completed {formatDateTime(step.completedAt)}
                </div>
              )}
            </div>
          </div>

          <div>
            {step.completed ? (
              <CheckCircleIconSolid className="h-6 w-6 text-green-500" />
            ) : canExecute ? (
              <Button size="sm" onClick={handleComplete} disabled={!isActive}>
                Complete
              </Button>
            ) : (
              <ClockIcon className="h-6 w-6 text-gray-400" />
            )}
          </div>
        </div>

        {step.notes && (
          <div className="mt-3 p-2 bg-blue-50 dark:bg-blue-900/20 rounded text-sm">
            <DocumentTextIcon className="h-4 w-4 inline mr-1" />
            {step.notes}
          </div>
        )}
      </Card>

      {/* Actual Data Modal */}
      <Modal
        isOpen={showActualData}
        onClose={() => setShowActualData(false)}
        title={`Record Actual ${step.type === 'buy' ? 'Purchase' : 'Sale'}`}
      >
        <form onSubmit={handleSubmitActualData} className="space-y-4">
          <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3 text-sm">
            <div>
              Expected: {formatNumber(step.quantity || 0)} ×{' '}
              {formatNumber(step.price || 0)} units
            </div>
          </div>

          <Input
            type="number"
            label="Actual Quantity"
            value={actualQuantity}
            onChange={e => setActualQuantity(e.target.value)}
            placeholder={step.quantity?.toString() || ''}
            min="1"
            required
          />

          <Input
            type="number"
            label="Actual Price per Unit"
            value={actualPrice}
            onChange={e => setActualPrice(e.target.value)}
            placeholder={step.price?.toString() || ''}
            min="1"
            required
          />

          <div className="flex justify-end space-x-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowActualData(false)}
            >
              Cancel
            </Button>
            <Button type="submit">Record & Complete</Button>
          </div>
        </form>
      </Modal>
    </>
  )
}

export function RouteExecution({
  session,
  onStartExecution,
  onPauseExecution,
  onResumeExecution,
  onStopExecution,
  onCompleteStep,
  onAddNote,
  onUpdateCargoCapacity: _onUpdateCargoCapacity,
}: RouteExecutionProps) {
  const [showStartModal, setShowStartModal] = useState(false)
  const [selectedRoute, setSelectedRoute] = useState<Route | null>(null)
  const [newNote, setNewNote] = useState('')

  const _startExecution = (route: Route) => {
    setSelectedRoute(route)
    setShowStartModal(true)
  }

  const handleStartExecution = (cargoCapacity: number) => {
    if (selectedRoute) {
      onStartExecution(selectedRoute, cargoCapacity)
      setSelectedRoute(null)
    }
  }

  const addNote = (e: React.FormEvent) => {
    e.preventDefault()
    if (newNote.trim()) {
      onAddNote(newNote.trim())
      setNewNote('')
    }
  }

  if (!session) {
    return (
      <>
        <Card className="p-8 text-center">
          <PlayIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
            No Active Route Execution
          </h3>
          <p className="text-gray-600 dark:text-gray-400">
            Select a route and click "Execute Route" to start tracking your
            trading progress.
          </p>
        </Card>

        <ExecutionStartModal
          isOpen={showStartModal}
          onClose={() => setShowStartModal(false)}
          route={selectedRoute}
          onStart={handleStartExecution}
        />
      </>
    )
  }

  const progress = (session.currentStep / session.steps.length) * 100
  const completedSteps = session.steps.filter(step => step.completed).length

  return (
    <div className="space-y-6">
      {/* Execution Header */}
      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold">
            Route Execution -{' '}
            {session.status.charAt(0).toUpperCase() + session.status.slice(1)}
          </h2>
          <div className="flex space-x-2">
            {session.status === 'active' && (
              <Button variant="outline" onClick={onPauseExecution}>
                <PauseIcon className="h-4 w-4 mr-2" />
                Pause
              </Button>
            )}
            {session.status === 'paused' && (
              <Button onClick={onResumeExecution}>
                <PlayIcon className="h-4 w-4 mr-2" />
                Resume
              </Button>
            )}
            <Button variant="outline" onClick={onStopExecution}>
              <StopIcon className="h-4 w-4 mr-2" />
              Stop
            </Button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mb-4">
          <div className="flex justify-between text-sm text-gray-600 dark:text-gray-400 mb-2">
            <span>
              Progress: {completedSteps} of {session.steps.length} steps
            </span>
            <span>{progress.toFixed(0)}%</span>
          </div>
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Session Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
          <div>
            <div className="text-gray-500">Started</div>
            <div className="font-semibold">
              {formatDateTime(session.startedAt)}
            </div>
          </div>
          <div>
            <div className="text-gray-500">Cargo Capacity</div>
            <div className="font-semibold">
              {formatNumber(session.cargoCapacity)}
            </div>
          </div>
          <div>
            <div className="text-gray-500">Expected Profit</div>
            <div className="font-semibold text-green-600">
              {formatNumber(session.totalProfit)} units
            </div>
          </div>
          <div>
            <div className="text-gray-500">Actual Profit</div>
            <div className="font-semibold">
              {session.actualProfit !== undefined
                ? `${formatNumber(session.actualProfit)} units`
                : 'TBD'}
            </div>
          </div>
        </div>
      </Card>

      {/* Execution Steps */}
      <div className="space-y-3">
        <h3 className="text-lg font-medium">Execution Steps</h3>
        {session.steps.map((step, index) => (
          <ExecutionStepCard
            key={step.id}
            step={step}
            onComplete={onCompleteStep}
            isActive={index === session.currentStep}
            canExecute={session.status === 'active'}
          />
        ))}
      </div>

      {/* Notes Section */}
      <Card className="p-4">
        <h4 className="font-medium mb-3">Execution Notes</h4>

        {session.status === 'active' && (
          <form onSubmit={addNote} className="flex space-x-2 mb-4">
            <Input
              value={newNote}
              onChange={e => setNewNote(e.target.value)}
              placeholder="Add a note about this execution..."
              className="flex-1"
            />
            <Button type="submit">Add Note</Button>
          </form>
        )}

        <div className="space-y-2">
          {session.notes.length === 0 ? (
            <p className="text-gray-500 text-sm">No notes yet</p>
          ) : (
            session.notes.map((note, index) => (
              <div
                key={index}
                className="p-2 bg-gray-50 dark:bg-gray-800 rounded text-sm"
              >
                {note}
              </div>
            ))
          )}
        </div>
      </Card>

      <ExecutionStartModal
        isOpen={showStartModal}
        onClose={() => setShowStartModal(false)}
        route={selectedRoute}
        onStart={handleStartExecution}
      />
    </div>
  )
}
