import { describe, it, expect, beforeEach, beforeAll, afterAll } from 'vitest'
import request from 'supertest'
import { app } from '@/server/index'
import { db, runMigrations } from '@/server/db/connection'
import { systems } from '@/server/db/schema/systems'
import { Server } from 'http'

describe('Systems API Integration Tests', () => {
  let server: Server

  beforeAll(async () => {
    await runMigrations()
    server = app.listen(0)
  })

  afterAll(async () => {
    if (server) {
      await new Promise(resolve => server.close(resolve))
    }
  })

  beforeEach(async () => {
    await db.delete(systems)
  })

  describe('GET /api/v1/systems', () => {
    it('should return empty array when no systems exist', async () => {
      const response = await request(app).get('/api/v1/systems').expect(200)

      expect(response.body.data).toEqual([])
      expect(response.body.pagination.total).toBe(0)
    })

    it('should return systems with pagination', async () => {
      const testSystems = [
        {
          name: 'Test System Alpha',
          galacticCoordX: 1000,
          galacticCoordY: 2000,
          galacticCoordZ: 3000,
          economyType: 'trading',
          economyStrength: 3,
          conflictLevel: 1,
          galaxy: 'Euclid',
        },
        {
          name: 'Test System Beta',
          galacticCoordX: 1100,
          galacticCoordY: 2100,
          galacticCoordZ: 3100,
          economyType: 'mining',
          economyStrength: 2,
          conflictLevel: 2,
          galaxy: 'Euclid',
        },
      ]

      for (const system of testSystems) {
        await db.insert(systems).values(system)
      }

      const response = await request(app).get('/api/v1/systems').expect(200)

      expect(response.body.data).toHaveLength(2)
      expect(response.body.pagination.total).toBe(2)
    })

    it('should filter systems by economy type', async () => {
      await db.insert(systems).values([
        {
          name: 'Trading Hub',
          galacticCoordX: 1000,
          galacticCoordY: 2000,
          galacticCoordZ: 3000,
          economyType: 'trading',
          economyStrength: 3,
          conflictLevel: 1,
          galaxy: 'Euclid',
        },
        {
          name: 'Mining Outpost',
          galacticCoordX: 1100,
          galacticCoordY: 2100,
          galacticCoordZ: 3100,
          economyType: 'mining',
          economyStrength: 2,
          conflictLevel: 2,
          galaxy: 'Euclid',
        },
      ])

      const response = await request(app)
        .get('/api/v1/systems')
        .query({ economyType: 'trading' })
        .expect(200)

      expect(response.body.data).toHaveLength(1)
      expect(response.body.data[0].name).toBe('Trading Hub')
    })
  })

  describe('POST /api/v1/systems', () => {
    it('should create a new system', async () => {
      const newSystem = {
        name: 'New System',
        galacticCoordX: 5000,
        galacticCoordY: 6000,
        galacticCoordZ: 7000,
        economyType: 'scientific',
        economyStrength: 3,
        conflictLevel: 0,
        galaxy: 'Euclid',
        hasSpaceStation: true,
        hasTradingPosts: true,
      }

      const response = await request(app)
        .post('/api/v1/systems')
        .send(newSystem)
        .expect(201)

      expect(response.body).toMatchObject({
        name: newSystem.name,
        galacticCoordX: newSystem.galacticCoordX,
        galacticCoordY: newSystem.galacticCoordY,
        galacticCoordZ: newSystem.galacticCoordZ,
        economyType: newSystem.economyType,
        economyStrength: newSystem.economyStrength,
        conflictLevel: newSystem.conflictLevel,
        galaxy: newSystem.galaxy,
        hasSpaceStation: newSystem.hasSpaceStation,
        hasTradingPosts: newSystem.hasTradingPosts,
      })
      expect(response.body.id).toBeDefined()
    })

    it('should validate required fields', async () => {
      const invalidSystem = {
        galacticCoordX: 1000,
        // Missing required fields: name, galacticCoordY, galacticCoordZ, economyType
      }

      const response = await request(app)
        .post('/api/v1/systems')
        .send(invalidSystem)
        .expect(400)

      expect(response.body.error).toBe('Validation Error')
      expect(response.body.details).toBeDefined()
    })
  })

  describe('GET /api/v1/systems/:id', () => {
    it('should return a single system by ID', async () => {
      const systemData = {
        name: 'Test System',
        galacticCoordX: 1000,
        galacticCoordY: 2000,
        galacticCoordZ: 3000,
        economyType: 'trading',
        economyStrength: 2,
        conflictLevel: 1,
        galaxy: 'Euclid',
      }

      const [created] = await db.insert(systems).values(systemData).returning()

      const response = await request(app)
        .get(`/api/v1/systems/${created.id}`)
        .expect(200)

      expect(response.body).toMatchObject({
        id: created.id,
        name: systemData.name,
        galacticCoordX: systemData.galacticCoordX,
        economyType: systemData.economyType,
      })
    })

    it('should return 404 for non-existent system', async () => {
      const response = await request(app)
        .get('/api/v1/systems/99999')
        .expect(404)

      expect(response.body.error).toBe('Not Found')
    })
  })

  describe('PUT /api/v1/systems/:id', () => {
    it('should update an existing system', async () => {
      const systemData = {
        name: 'Original System',
        galacticCoordX: 1000,
        galacticCoordY: 2000,
        galacticCoordZ: 3000,
        economyType: 'trading',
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

      const response = await request(app)
        .put(`/api/v1/systems/${created.id}`)
        .send(updateData)
        .expect(200)

      expect(response.body.name).toBe('Updated System')
      expect(response.body.economyStrength).toBe(3)
      expect(response.body.conflictLevel).toBe(2)
      expect(response.body.economyType).toBe('trading') // Should remain unchanged
    })

    it('should return 404 when updating non-existent system', async () => {
      const response = await request(app)
        .put('/api/v1/systems/99999')
        .send({ name: 'Updated' })
        .expect(404)

      expect(response.body.error).toBe('Not Found')
    })
  })

  describe('DELETE /api/v1/systems/:id', () => {
    it('should delete an existing system', async () => {
      const systemData = {
        name: 'To Delete',
        galacticCoordX: 1000,
        galacticCoordY: 2000,
        galacticCoordZ: 3000,
        economyType: 'trading',
        economyStrength: 2,
        conflictLevel: 1,
        galaxy: 'Euclid',
      }

      const [created] = await db.insert(systems).values(systemData).returning()

      await request(app).delete(`/api/v1/systems/${created.id}`).expect(204)

      // Verify system was deleted
      await request(app).get(`/api/v1/systems/${created.id}`).expect(404)
    })
  })

  describe('GET /api/v1/systems/within-radius', () => {
    it('should find systems within radius', async () => {
      await db.insert(systems).values([
        {
          name: 'Nearby System',
          galacticCoordX: 1000,
          galacticCoordY: 2000,
          galacticCoordZ: 3000,
          economyType: 'trading',
          economyStrength: 2,
          conflictLevel: 1,
          galaxy: 'Euclid',
        },
        {
          name: 'Far System',
          galacticCoordX: 5000,
          galacticCoordY: 6000,
          galacticCoordZ: 7000,
          economyType: 'mining',
          economyStrength: 2,
          conflictLevel: 1,
          galaxy: 'Euclid',
        },
      ])

      const response = await request(app)
        .get('/api/v1/systems/within-radius')
        .query({
          centerX: 1000,
          centerY: 2000,
          centerZ: 3000,
          radius: 1000,
        })
        .expect(200)

      expect(response.body).toHaveLength(1)
      expect(response.body[0].name).toBe('Nearby System')
    })

    it('should validate radius search parameters', async () => {
      const response = await request(app)
        .get('/api/v1/systems/within-radius')
        .query({
          centerX: 1000,
          // Missing required parameters: centerY, centerZ, radius
        })
        .expect(400)

      expect(response.body.error).toBe('Validation Error')
    })
  })

  describe('GET /api/v1/systems/nearest', () => {
    it('should find nearest systems to coordinates', async () => {
      await db.insert(systems).values([
        {
          name: 'Close System',
          galacticCoordX: 1100,
          galacticCoordY: 2100,
          galacticCoordZ: 3100,
          economyType: 'trading',
          economyStrength: 2,
          conflictLevel: 1,
          galaxy: 'Euclid',
        },
        {
          name: 'Far System',
          galacticCoordX: 5000,
          galacticCoordY: 6000,
          galacticCoordZ: 7000,
          economyType: 'mining',
          economyStrength: 2,
          conflictLevel: 1,
          galaxy: 'Euclid',
        },
      ])

      const response = await request(app)
        .get('/api/v1/systems/nearest')
        .query({
          x: 1000,
          y: 2000,
          z: 3000,
          limit: 5,
        })
        .expect(200)

      expect(response.body).toHaveLength(2)
      expect(response.body[0].system.name).toBe('Close System') // Closer should be first
      expect(response.body[0].distance).toBeLessThan(response.body[1].distance)
    })
  })
})
