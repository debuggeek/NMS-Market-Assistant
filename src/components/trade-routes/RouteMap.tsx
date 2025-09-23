import React, { useState, useEffect, useRef } from 'react'
import {
  SingleHopRoute,
  MultiHopRoute,
} from '../../server/services/TradeRouteService'
import { Card, Button } from '../ui'
import { Modal } from '../ui/Modal'
import {
  MapIcon as _MapIcon,
  MagnifyingGlassPlusIcon,
  MagnifyingGlassMinusIcon,
  ArrowsPointingOutIcon,
} from '@heroicons/react/24/outline'
import { formatDistance } from '../../utils/formatters'

type Route = SingleHopRoute | MultiHopRoute

interface RouteMapProps {
  route: Route | null
  isOpen: boolean
  onClose: () => void
}

interface SystemNode {
  id: string
  name: string
  x: number
  y: number
  economyType: string
  conflictLevel: number
}

interface RouteConnection {
  from: SystemNode
  to: SystemNode
  item?: string
  profit: number
  distance: number
  risk: 'low' | 'medium' | 'high'
}

function isMultiHopRoute(route: Route): route is MultiHopRoute {
  return 'legs' in route
}

function generateSystemNodes(route: Route): {
  nodes: SystemNode[]
  connections: RouteConnection[]
} {
  if (isMultiHopRoute(route)) {
    const nodes: SystemNode[] = []
    const connections: RouteConnection[] = []
    const addedSystems = new Set<string>()

    // Add all unique systems from the route legs
    route.legs.forEach(leg => {
      if (!addedSystems.has(leg.buySystem.name)) {
        nodes.push({
          id: leg.buySystem.id.toString(),
          name: leg.buySystem.name,
          x: Math.random() * 400 + 50, // Random positioning for demo
          y: Math.random() * 300 + 50,
          economyType: leg.buySystem.economyType || 'trading',
          conflictLevel: leg.buySystem.conflictLevel || 0,
        })
        addedSystems.add(leg.buySystem.name)
      }

      if (!addedSystems.has(leg.sellSystem.name)) {
        nodes.push({
          id: leg.sellSystem.id.toString(),
          name: leg.sellSystem.name,
          x: Math.random() * 400 + 50,
          y: Math.random() * 300 + 50,
          economyType: leg.sellSystem.economyType || 'trading',
          conflictLevel: leg.sellSystem.conflictLevel || 0,
        })
        addedSystems.add(leg.sellSystem.name)
      }
    })

    // Create connections between systems
    route.legs.forEach(leg => {
      const fromNode = nodes.find(n => n.name === leg.buySystem.name)
      const toNode = nodes.find(n => n.name === leg.sellSystem.name)

      if (fromNode && toNode) {
        connections.push({
          from: fromNode,
          to: toNode,
          item: leg.item.name,
          profit: leg.totalProfit,
          distance: leg.distance,
          risk: leg.risk,
        })
      }
    })

    return { nodes, connections }
  } else {
    const nodes: SystemNode[] = [
      {
        id: route.buySystem.id.toString(),
        name: route.buySystem.name,
        x: 100,
        y: 200,
        economyType: route.buySystem.economyType || 'trading',
        conflictLevel: route.buySystem.conflictLevel || 0,
      },
      {
        id: route.sellSystem.id.toString(),
        name: route.sellSystem.name,
        x: 400,
        y: 200,
        economyType: route.sellSystem.economyType || 'trading',
        conflictLevel: route.sellSystem.conflictLevel || 0,
      },
    ]

    const connections: RouteConnection[] = [
      {
        from: nodes[0],
        to: nodes[1],
        item: route.item.name,
        profit: route.totalProfit,
        distance: route.distance,
        risk: route.risk,
      },
    ]

    return { nodes, connections }
  }
}

function getEconomyColor(economyType: string): string {
  const colors: { [key: string]: string } = {
    manufacturing: '#ef4444',
    trading: '#3b82f6',
    mining: '#f59e0b',
    technology: '#8b5cf6',
    scientific: '#10b981',
    power_generation: '#f97316',
    commercial: '#06b6d4',
  }
  return colors[economyType] || '#6b7280'
}

function getConflictIcon(level: number): string {
  if (level === 0) return '🟢'
  if (level === 1) return '🟡'
  if (level === 2) return '🟠'
  return '🔴'
}

function getRiskColor(risk: 'low' | 'medium' | 'high'): string {
  switch (risk) {
    case 'low':
      return '#10b981'
    case 'medium':
      return '#f59e0b'
    case 'high':
      return '#ef4444'
  }
}

export function RouteMap({ route, isOpen, onClose }: RouteMapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [selectedNode, setSelectedNode] = useState<SystemNode | null>(null)

  useEffect(() => {
    if (!route || !canvasRef.current) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Set canvas size
    canvas.width = 600
    canvas.height = 400

    const { nodes, connections } = generateSystemNodes(route)

    // Clear canvas
    ctx.fillStyle = '#1f2937'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    // Apply zoom and pan
    ctx.save()
    ctx.scale(zoom, zoom)
    ctx.translate(pan.x, pan.y)

    // Draw connections first (so they appear behind nodes)
    connections.forEach(connection => {
      ctx.beginPath()
      ctx.strokeStyle = getRiskColor(connection.risk)
      ctx.lineWidth = 3
      ctx.setLineDash([5, 5])
      ctx.moveTo(connection.from.x, connection.from.y)
      ctx.lineTo(connection.to.x, connection.to.y)
      ctx.stroke()
      ctx.setLineDash([])

      // Draw arrow
      const angle = Math.atan2(
        connection.to.y - connection.from.y,
        connection.to.x - connection.from.x
      )
      const arrowLength = 15
      const arrowAngle = 0.5

      ctx.save()
      ctx.translate(connection.to.x, connection.to.y)
      ctx.rotate(angle)
      ctx.beginPath()
      ctx.moveTo(-arrowLength, -arrowLength * Math.tan(arrowAngle))
      ctx.lineTo(0, 0)
      ctx.lineTo(-arrowLength, arrowLength * Math.tan(arrowAngle))
      ctx.stroke()
      ctx.restore()

      // Draw connection info at midpoint
      const midX = (connection.from.x + connection.to.x) / 2
      const midY = (connection.from.y + connection.to.y) / 2

      ctx.fillStyle = '#ffffff'
      ctx.font = '12px Arial'
      ctx.textAlign = 'center'
      ctx.fillText(
        `${connection.item || 'Trade'} • ${formatDistance(connection.distance)}`,
        midX,
        midY - 10
      )
    })

    // Draw nodes
    nodes.forEach(node => {
      ctx.beginPath()
      ctx.arc(node.x, node.y, 20, 0, 2 * Math.PI)
      ctx.fillStyle = getEconomyColor(node.economyType)
      ctx.fill()
      ctx.strokeStyle = selectedNode?.id === node.id ? '#fbbf24' : '#ffffff'
      ctx.lineWidth = selectedNode?.id === node.id ? 3 : 1
      ctx.stroke()

      // Draw system name
      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 14px Arial'
      ctx.textAlign = 'center'
      ctx.fillText(node.name, node.x, node.y + 40)

      // Draw conflict level
      ctx.font = '16px Arial'
      ctx.fillText(getConflictIcon(node.conflictLevel), node.x, node.y + 5)
    })

    ctx.restore()
  }, [route, zoom, pan, selectedNode])

  const handleCanvasClick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    if (!route || !canvasRef.current) return

    const canvas = canvasRef.current
    const rect = canvas.getBoundingClientRect()
    const x = (event.clientX - rect.left - pan.x) / zoom
    const y = (event.clientY - rect.top - pan.y) / zoom

    const { nodes } = generateSystemNodes(route)
    const clickedNode = nodes.find(node => {
      const distance = Math.sqrt(
        Math.pow(x - node.x, 2) + Math.pow(y - node.y, 2)
      )
      return distance <= 20
    })

    setSelectedNode(clickedNode || null)
  }

  const zoomIn = () => setZoom(prev => Math.min(prev * 1.2, 3))
  const zoomOut = () => setZoom(prev => Math.max(prev / 1.2, 0.5))
  const resetView = () => {
    setZoom(1)
    setPan({ x: 0, y: 0 })
    setSelectedNode(null)
  }

  if (!route) return null

  const isMultiHop = isMultiHopRoute(route)

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Route Map" maxWidth="4xl">
      <div className="space-y-4">
        {/* Map Controls */}
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-600 dark:text-gray-400">
            {isMultiHop ? `${route.legs.length}-Hop Route` : 'Single Hop Route'}{' '}
            Visualization
          </div>
          <div className="flex space-x-2">
            <Button variant="outline" size="sm" onClick={zoomOut}>
              <MagnifyingGlassMinusIcon className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={zoomIn}>
              <MagnifyingGlassPlusIcon className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={resetView}>
              <ArrowsPointingOutIcon className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Map Canvas */}
        <Card className="p-4">
          <canvas
            ref={canvasRef}
            onClick={handleCanvasClick}
            className="w-full border border-gray-200 dark:border-gray-600 rounded cursor-pointer"
            style={{ backgroundColor: '#1f2937' }}
          />
        </Card>

        {/* Legend */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <Card className="p-3">
            <h4 className="font-medium mb-2">Economy Types</h4>
            <div className="grid grid-cols-2 gap-2">
              {[
                {
                  type: 'manufacturing',
                  label: 'Manufacturing',
                  color: '#ef4444',
                },
                { type: 'trading', label: 'Trading', color: '#3b82f6' },
                { type: 'mining', label: 'Mining', color: '#f59e0b' },
                { type: 'technology', label: 'Technology', color: '#8b5cf6' },
                { type: 'scientific', label: 'Scientific', color: '#10b981' },
                { type: 'commercial', label: 'Commercial', color: '#06b6d4' },
              ].map(economy => (
                <div key={economy.type} className="flex items-center space-x-2">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: economy.color }}
                  />
                  <span>{economy.label}</span>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-3">
            <h4 className="font-medium mb-2">Conflict Levels</h4>
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <span>🟢</span>
                <span>Peaceful</span>
              </div>
              <div className="flex items-center space-x-2">
                <span>🟡</span>
                <span>Low Conflict</span>
              </div>
              <div className="flex items-center space-x-2">
                <span>🟠</span>
                <span>Medium Conflict</span>
              </div>
              <div className="flex items-center space-x-2">
                <span>🔴</span>
                <span>High Conflict</span>
              </div>
            </div>
          </Card>
        </div>

        {/* Selected System Info */}
        {selectedNode && (
          <Card className="p-4">
            <h4 className="font-medium mb-2">System Information</h4>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
              <div>
                <span className="text-gray-500">Name:</span>
                <div className="font-semibold">{selectedNode.name}</div>
              </div>
              <div>
                <span className="text-gray-500">Economy:</span>
                <div className="font-semibold capitalize">
                  {selectedNode.economyType.replace('_', ' ')}
                </div>
              </div>
              <div>
                <span className="text-gray-500">Conflict Level:</span>
                <div className="font-semibold">
                  {getConflictIcon(selectedNode.conflictLevel)} Level{' '}
                  {selectedNode.conflictLevel}
                </div>
              </div>
            </div>
          </Card>
        )}

        {/* Disclaimer */}
        <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-3">
          <p className="text-sm text-blue-700 dark:text-blue-300">
            <strong>Note:</strong> This is a conceptual visualization. Actual
            system positions in No Man's Sky may vary. The map shows the trade
            route connections and system economy types for planning purposes.
          </p>
        </div>
      </div>
    </Modal>
  )
}
