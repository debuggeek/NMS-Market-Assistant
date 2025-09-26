import { describe, it, expect, beforeEach, beforeAll } from 'vitest'
import { db, runMigrations } from '@/server/db/connection'
import { systems } from '@/server/db/schema/systems'
import { requestApp } from '../../utils/httpClient'

describe('Systems API Integration Tests', () => {
  beforeAll(async () => {
    await runMigrations()
  })

  beforeEach(async () => {
    await db.delete(systems)
  })

  describe('GET /api/v1/systems', () => {
    it('should return empty array when no systems exist', async () => {
      const response = await requestApp<{
        data: unknown[]
        pagination: { total: number }
      }>({
        method: 'GET',
        path: '/api/v1/systems',
      })

      expect(response.status).toBe(200)
      expect(response.body?.data).toEqual([])
      expect(response.body?.pagination.total).toBe(0)
    })

    it('should return systems with pagination', async () => {
      const testSystems = [
        {
          name: 'Test System Alpha',
          galacticCoordX: 120,
          galacticCoordY: 25,
          galacticCoordZ: -320,
          economyType: 'Trading',
          economyStrength: 3,
          conflictLevel: 1,
          galaxy: 'Euclid',
        },
        {
          name: 'Test System Beta',
          galacticCoordX: -480,
          galacticCoordY: -40,
          galacticCoordZ: 640,
          economyType: 'Mining',
          economyStrength: 2,
          conflictLevel: 2,
          galaxy: 'Euclid',
        },
      ]

      for (const system of testSystems) {
        await db.insert(systems).values(system)
      }

      const response = await requestApp<{
        data: any[]
        pagination: { total: number }
      }>({
        method: 'GET',
        path: '/api/v1/systems',
      })

      expect(response.status).toBe(200)
      expect(response.body?.data).toHaveLength(2)
      expect(response.body?.pagination.total).toBe(2)
    })

    it('should filter systems by economy type', async () => {
      await db.insert(systems).values([
        {
          name: 'Trading Hub',
          galacticCoordX: 150,
          galacticCoordY: 30,
          galacticCoordZ: -450,
          economyType: 'Trading',
          economyStrength: 3,
          conflictLevel: 1,
          galaxy: 'Euclid',
        },
        {
          name: 'Mining Outpost',
          galacticCoordX: -220,
          galacticCoordY: -15,
          galacticCoordZ: 520,
          economyType: 'Mining',
          economyStrength: 2,
          conflictLevel: 2,
          galaxy: 'Euclid',
        },
      ])

      const response = await requestApp<{ data: any[] }>({
        method: 'GET',
        path: '/api/v1/systems',
        query: { economyType: 'Trading' },
      })

      expect(response.status).toBe(200)
      expect(response.body?.data).toHaveLength(1)
      expect(response.body?.data[0].name).toBe('Trading Hub')
    })
  })

  describe('POST /api/v1/systems', () => {
    it('should create a new system', async () => {
      const newSystem = {
        name: 'New System',
        galacticCoordX: 360,
        galacticCoordY: 60,
        galacticCoordZ: -980,
        economyType: 'Scientific',
        economyStrength: 3,
        conflictLevel: 0,
        galaxy: 'Euclid',
        hasSpaceStation: true,
        hasTradingPosts: true,
      }

      const response = await requestApp<{ data: any }>({
        method: 'POST',
        path: '/api/v1/systems',
        body: newSystem,
      })

      expect(response.status).toBe(201)
      const created = response.body?.data
      expect(created?.id).toBeDefined()
      expect(created?.name).toBe(newSystem.name)
      expect(created?.coordinates?.galactic?.x).toBe(newSystem.galacticCoordX)
      expect(created?.coordinates?.galactic?.y).toBe(newSystem.galacticCoordY)
      expect(created?.coordinates?.galactic?.z).toBe(newSystem.galacticCoordZ)
      expect(created?.economy?.type).toBe(newSystem.economyType)
      expect(created?.economy?.strength).toBe('Strong')
      expect(created?.conflict?.level).toBe(newSystem.conflictLevel)
      expect(created?.galaxy).toBe(newSystem.galaxy)
      expect(Boolean(created?.hasSpaceStation)).toBe(newSystem.hasSpaceStation)
      expect(Boolean(created?.hasTradingPosts)).toBe(newSystem.hasTradingPosts)
    })

    it('should validate required fields', async () => {
      const invalidSystem = {
        galacticCoordX: 1000,
        // Missing required fields: name, galacticCoordY, galacticCoordZ, economyType
      }

      const response = await requestApp<{ error: string; details: unknown }>({
        method: 'POST',
        path: '/api/v1/systems',
        body: invalidSystem,
      })

      expect(response.status).toBe(400)
      expect(response.body?.error).toBe('Validation failed')
      expect(response.body?.details).toBeDefined()
    })
  })

  describe('GET /api/v1/systems/:id', () => {
    it('should return a single system by ID', async () => {
      const systemData = {
        name: 'Test System',
        galacticCoordX: 210,
        galacticCoordY: -30,
        galacticCoordZ: 480,
        economyType: 'Trading',
        economyStrength: 2,
        conflictLevel: 1,
        galaxy: 'Euclid',
      }

      const [created] = await db.insert(systems).values(systemData).returning()

      const response = await requestApp<{ data: any }>({
        method: 'GET',
        path: `/api/v1/systems/${created.id}`,
      })

      expect(response.status).toBe(200)
      const fetched = response.body?.data
      expect(fetched?.id).toBe(created.id)
      expect(fetched?.name).toBe(systemData.name)
      expect(fetched?.coordinates?.galactic?.x).toBe(systemData.galacticCoordX)
      expect(fetched?.economy?.type).toBe(systemData.economyType)
    })

    it('should return 404 for non-existent system', async () => {
      const response = await requestApp<{ error: string }>({
        method: 'GET',
        path: '/api/v1/systems/99999',
      })

      expect(response.status).toBe(404)
      expect(response.body?.error).toContain('not found')
    })
  })

  describe('PUT /api/v1/systems/:id', () => {
    it('should update an existing system', async () => {
      const systemData = {
        name: 'Original System',
        galacticCoordX: -320,
        galacticCoordY: 45,
        galacticCoordZ: -760,
        economyType: 'Trading',
        economyStrength: 2,
        conflictLevel: 1,
        galaxy: 'Euclid',
      }

      const [created] = await db.insert(systems).values(systemData).returning()

      const updateData = {
        name: 'Updated System',
        economyStrength: 3,
        conflictLevel: 2,
      }

      const response = await requestApp<{ data: any }>({
        method: 'PUT',
        path: `/api/v1/systems/${created.id}`,
        body: updateData,
      })

      expect(response.status).toBe(200)
      const updated = response.body?.data
      expect(updated?.name).toBe('Updated System')
      expect(updated?.economy?.strength).toBe('Strong')
      expect(updated?.conflict?.level).toBe(2)
      expect(updated?.economy?.type).toBe('Trading') // Should remain unchanged
    })

    it('should return 404 when updating non-existent system', async () => {
      const response = await requestApp<{ error: string }>({
        method: 'PUT',
        path: '/api/v1/systems/99999',
        body: { name: 'Updated' },
      })

      expect(response.status).toBe(404)
      expect(response.body?.error).toContain('not found')
    })
  })

  describe('DELETE /api/v1/systems/:id', () => {
    it('should delete an existing system', async () => {
      const systemData = {
        name: 'To Delete',
        galacticCoordX: 95,
        galacticCoordY: -20,
        galacticCoordZ: 150,
        economyType: 'Trading',
        economyStrength: 2,
        conflictLevel: 1,
        galaxy: 'Euclid',
      }

      const [created] = await db.insert(systems).values(systemData).returning()

      const deleteResponse = await requestApp<{ deletedId: number }>({
        method: 'DELETE',
        path: `/api/v1/systems/${created.id}`,
      })

      expect(deleteResponse.status).toBe(200)
      expect(deleteResponse.body?.deletedId).toBe(created.id)

      // Verify system was deleted
      const fetchResponse = await requestApp({
        method: 'GET',
        path: `/api/v1/systems/${created.id}`,
      })

      expect(fetchResponse.status).toBe(404)
    })
  })

  describe('GET /api/v1/systems/near', () => {
    it('should find systems within radius', async () => {
      await db.insert(systems).values([
        {
          name: 'Nearby System',
          galacticCoordX: 90,
          galacticCoordY: 15,
          galacticCoordZ: -210,
          economyType: 'Trading',
          economyStrength: 2,
          conflictLevel: 1,
          galaxy: 'Euclid',
        },
        {
          name: 'Far System',
          galacticCoordX: -540,
          galacticCoordY: -60,
          galacticCoordZ: 880,
          economyType: 'Mining',
          economyStrength: 2,
          conflictLevel: 1,
          galaxy: 'Euclid',
        },
      ])

      const response = await requestApp<{ data: any[] }>({
        method: 'GET',
        path: '/api/v1/systems/near',
        query: {
          x: 80,
          y: 10,
          z: -200,
          radius: 200,
        },
      })

      expect(response.status).toBe(200)
      expect(response.body?.data).toHaveLength(1)
      expect(response.body?.data[0].name).toBe('Nearby System')
    })

    it('should validate radius search parameters', async () => {
      const response = await requestApp<{ error: string }>({
        method: 'GET',
        path: '/api/v1/systems/near',
        query: {
          x: 1000,
          // Missing required parameters y, z, radius
        } as any,
      })

      expect(response.status).toBe(400)
      expect(response.body?.error).toBe('Validation failed')
    })
  })

  describe('GET /api/v1/systems/nearest', () => {
    it('should find nearest systems to coordinates', async () => {
      await db.insert(systems).values([
        {
          name: 'Close System',
          galacticCoordX: 95,
          galacticCoordY: 12,
          galacticCoordZ: -190,
          economyType: 'Trading',
          economyStrength: 2,
          conflictLevel: 1,
          galaxy: 'Euclid',
        },
        {
          name: 'Far System',
          galacticCoordX: -520,
          galacticCoordY: -75,
          galacticCoordZ: 860,
          economyType: 'Mining',
          economyStrength: 2,
          conflictLevel: 1,
          galaxy: 'Euclid',
        },
      ])

      const response = await requestApp<{
        data: Array<{ system: any; distance: number }>
      }>({
        method: 'GET',
        path: '/api/v1/systems/nearest',
        query: {
          x: 80,
          y: 10,
          z: -200,
          limit: 5,
        },
      })

      expect(response.status).toBe(200)
      expect(response.body?.data).toHaveLength(2)
      expect(response.body?.data[0].system.name).toBe('Close System') // Closer should be first
      expect(response.body?.data[0].distance).toBeLessThan(
        response.body?.data[1].distance
      )
    })
  })
})
