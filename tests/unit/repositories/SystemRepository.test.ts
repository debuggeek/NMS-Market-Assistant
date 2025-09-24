import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { inArray } from 'drizzle-orm'
import { db, runMigrations } from '@/server/db/connection'
import { SystemRepository } from '@/server/repositories/SystemRepository'
import { systems } from '@/server/db/schema/systems'
import { NewSystem, EconomyType, EconomyStrength } from '@/server/db/schema'

describe('SystemRepository', () => {
  let systemRepository: SystemRepository
  let createdSystems: number[] = []

  beforeEach(async () => {
    console.log('🧪 Setting up test environment...')
    await runMigrations()
    console.log('✅ Test database initialized successfully')
    systemRepository = new SystemRepository()
  })

  afterEach(async () => {
    console.log('🧹 Cleaning up test environment...')
    if (createdSystems.length > 0) {
      await db.delete(systems).where(inArray(systems.id, createdSystems))
      createdSystems = []
    }
  })

  describe('Basic Operations', () => {
    it('should find system by name', async () => {
      const systemData: NewSystem = {
        name: 'Test System Alpha',
        economyType: 'Trading' as EconomyType,
        economyStrength: 2 as EconomyStrength,
        conflictLevel: 1,
        galaxy: 'Euclid',
        region: 'Test Region',
      }

      const created = await systemRepository.create(systemData)
      createdSystems.push(created.id)

      const found = await systemRepository.findByName('Test System Alpha')
      expect(found).toBeTruthy()
      expect(found?.name).toBe('Test System Alpha')
    })

    it('should search systems by name pattern', async () => {
      const systemData1: NewSystem = {
        name: 'Alpha Base System',
        economyType: 'Trading' as EconomyType,
        economyStrength: 2 as EconomyStrength,
        galaxy: 'Euclid',
      }

      const systemData2: NewSystem = {
        name: 'Alpha Trading Post',
        economyType: 'Manufacturing' as EconomyType,
        economyStrength: 3 as EconomyStrength,
        galaxy: 'Euclid',
      }

      const created1 = await systemRepository.create(systemData1)
      const created2 = await systemRepository.create(systemData2)
      createdSystems.push(created1.id, created2.id)

      const results = await systemRepository.searchByName('Alpha')
      expect(results).toHaveLength(2)
      expect(results.map(s => s.name)).toContain('Alpha Base System')
      expect(results.map(s => s.name)).toContain('Alpha Trading Post')
    })

    it('should find systems by economy type', async () => {
      const systemData: NewSystem = {
        name: 'Mining System',
        economyType: 'Mining' as EconomyType,
        economyStrength: 3 as EconomyStrength,
        galaxy: 'Euclid',
      }

      const created = await systemRepository.create(systemData)
      createdSystems.push(created.id)

      const results = await systemRepository.findByEconomyType(
        'Mining' as EconomyType
      )
      expect(results.length).toBeGreaterThan(0)
      expect(results.some(s => s.name === 'Mining System')).toBe(true)
    })

    it('should find systems by economy strength', async () => {
      const systemData: NewSystem = {
        name: 'Strong Economy System',
        economyType: 'Trading' as EconomyType,
        economyStrength: 3 as EconomyStrength,
        galaxy: 'Euclid',
      }

      const created = await systemRepository.create(systemData)
      createdSystems.push(created.id)

      const results = await systemRepository.findByEconomyStrength(
        3 as EconomyStrength
      )
      expect(results.length).toBeGreaterThan(0)
      expect(results.some(s => s.name === 'Strong Economy System')).toBe(true)
    })

    it('should find systems by galaxy', async () => {
      const systemData: NewSystem = {
        name: 'Eissentam System',
        economyType: 'Scientific' as EconomyType,
        economyStrength: 2 as EconomyStrength,
        galaxy: 'Eissentam',
      }

      const created = await systemRepository.create(systemData)
      createdSystems.push(created.id)

      const results = await systemRepository.findByGalaxy('Eissentam')
      expect(results.length).toBeGreaterThan(0)
      expect(results.some(s => s.name === 'Eissentam System')).toBe(true)
    })
  })

  describe('Coordinate-based Operations', () => {
    it('should find system by signal booster coordinates', async () => {
      const systemData: NewSystem = {
        name: 'Coordinate Test System',
        economyType: 'Trading' as EconomyType,
        economyStrength: 2 as EconomyStrength,
        galaxy: 'Euclid',
        signalBoosterCoords: 'HUKYA:046A:0081:0D6D:0038',
      }

      const created = await systemRepository.create(systemData)
      createdSystems.push(created.id)

      const found = await systemRepository.findBySignalBoosterCoords(
        'HUKYA:046A:0081:0D6D:0038'
      )
      expect(found).toBeTruthy()
      expect(found?.name).toBe('Coordinate Test System')
    })

    it('should find system by portal address', async () => {
      const systemData: NewSystem = {
        name: 'Portal Test System',
        economyType: 'Trading' as EconomyType,
        economyStrength: 2 as EconomyStrength,
        galaxy: 'Euclid',
        portalAddress: '146D038A046A',
      }

      const created = await systemRepository.create(systemData)
      createdSystems.push(created.id)

      const found = await systemRepository.findByPortalAddress('146D038A046A')
      expect(found).toBeTruthy()
      expect(found?.name).toBe('Portal Test System')
    })

    it('should find systems within radius', async () => {
      const systemData1: NewSystem = {
        name: 'Center System',
        economyType: 'Trading' as EconomyType,
        economyStrength: 2 as EconomyStrength,
        galaxy: 'Euclid',
        galacticCoordX: 1000,
        galacticCoordY: 2000,
        galacticCoordZ: 3000,
      }

      const systemData2: NewSystem = {
        name: 'Near System',
        economyType: 'Manufacturing' as EconomyType,
        economyStrength: 3 as EconomyStrength,
        galaxy: 'Euclid',
        galacticCoordX: 1100,
        galacticCoordY: 2100,
        galacticCoordZ: 3100,
      }

      const created1 = await systemRepository.create(systemData1)
      const created2 = await systemRepository.create(systemData2)
      createdSystems.push(created1.id, created2.id)

      const results = await systemRepository.findWithinRadius({
        centerX: 1000,
        centerY: 2000,
        centerZ: 3000,
        radius: 200,
      })

      expect(results.some(s => s.name === 'Center System')).toBe(true)
      expect(results.some(s => s.name === 'Near System')).toBe(true)
    })

    it('should find nearest systems', async () => {
      const systemData: NewSystem = {
        name: 'Nearest Test System',
        economyType: 'Trading' as EconomyType,
        economyStrength: 2 as EconomyStrength,
        galaxy: 'Euclid',
        galacticCoordX: 500,
        galacticCoordY: 600,
        galacticCoordZ: 700,
      }

      const created = await systemRepository.create(systemData)
      createdSystems.push(created.id)

      const results = await systemRepository.findNearest(
        { x: 500, y: 600, z: 700 },
        10
      )
      expect(results.some(r => r.system.name === 'Nearest Test System')).toBe(
        true
      )
      expect(results.every(r => typeof r.distance === 'number')).toBe(true)
    })

    it('should update system coordinates', async () => {
      const systemData: NewSystem = {
        name: 'Coordinate Update System',
        economyType: 'Trading' as EconomyType,
        economyStrength: 2 as EconomyStrength,
        galaxy: 'Euclid',
      }

      const created = await systemRepository.create(systemData)
      createdSystems.push(created.id)

      const updated = await systemRepository.updateCoordinates(created.id, {
        signalBoosterCoords: 'NEW:COORDS:HERE',
        portalAddress: 'NEWPORTALADDR',
        galacticCoords: { x: 1234, y: 5678, z: 9012 },
      })

      expect(updated).toBeTruthy()
      expect(updated?.signalBoosterCoords).toBe('NEW:COORDS:HERE')
      expect(updated?.portalAddress).toBe('NEWPORTALADDR')
      expect(updated?.galacticCoordX).toBe(1234)
    })
  })

  describe('Statistics and Analytics', () => {
    it('should get economy types', async () => {
      const systemData: NewSystem = {
        name: 'Economy Type Test',
        economyType: 'Power Generation' as EconomyType,
        economyStrength: 2 as EconomyStrength,
        galaxy: 'Euclid',
      }

      const created = await systemRepository.create(systemData)
      createdSystems.push(created.id)

      const economyTypes = await systemRepository.getEconomyTypes()
      expect(economyTypes).toContain('Power Generation')
    })

    it('should get economy statistics', async () => {
      const systemData1: NewSystem = {
        name: 'Stats Test 1',
        economyType: 'Manufacturing' as EconomyType,
        economyStrength: 2 as EconomyStrength,
        galaxy: 'Euclid',
      }

      const systemData2: NewSystem = {
        name: 'Stats Test 2',
        economyType: 'Manufacturing' as EconomyType,
        economyStrength: 3 as EconomyStrength,
        galaxy: 'Euclid',
      }

      const created1 = await systemRepository.create(systemData1)
      const created2 = await systemRepository.create(systemData2)
      createdSystems.push(created1.id, created2.id)

      const stats = await systemRepository.getEconomyStats()
      const manufacturingStats = stats.find(
        s => s.economyType === 'Manufacturing'
      )

      expect(manufacturingStats).toBeTruthy()
      expect(manufacturingStats?.totalSystems).toBeGreaterThanOrEqual(2)
    })

    it('should get conflict level statistics', async () => {
      const systemData: NewSystem = {
        name: 'Conflict Test System',
        economyType: 'Trading' as EconomyType,
        economyStrength: 2 as EconomyStrength,
        galaxy: 'Euclid',
        conflictLevel: 2,
      }

      const created = await systemRepository.create(systemData)
      createdSystems.push(created.id)

      const stats = await systemRepository.getConflictStats()
      const mediumConflict = stats.find(s => s.level === 2)

      expect(mediumConflict).toBeTruthy()
      expect(mediumConflict?.name).toBe('Medium Conflict')
    })

    it('should get galaxy statistics', async () => {
      const systemData: NewSystem = {
        name: 'Galaxy Stats Test',
        economyType: 'Trading' as EconomyType,
        economyStrength: 2 as EconomyStrength,
        galaxy: 'TestGalaxy',
        conflictLevel: 1,
      }

      const created = await systemRepository.create(systemData)
      createdSystems.push(created.id)

      const stats = await systemRepository.getGalaxyStats()
      const testGalaxyStats = stats.find(s => s.galaxy === 'TestGalaxy')

      expect(testGalaxyStats).toBeTruthy()
      expect(testGalaxyStats?.systemCount).toBeGreaterThanOrEqual(1)
      expect(testGalaxyStats?.economyDistribution).toBeDefined()
    })
  })

  describe('Specialized Queries', () => {
    it('should find best trading systems', async () => {
      const systemData: NewSystem = {
        name: 'Best Trading System',
        economyType: 'Trading' as EconomyType,
        economyStrength: 3 as EconomyStrength,
        galaxy: 'Euclid',
        hasSpaceStation: true,
      }

      const created = await systemRepository.create(systemData)
      createdSystems.push(created.id)

      const results = await systemRepository.findBestTradingSystems(
        ['Trading'],
        20
      )
      expect(results.some(s => s.name === 'Best Trading System')).toBe(true)
      expect(results.every(s => s.hasSpaceStation === true)).toBe(true)
      expect(results.every(s => s.economyStrength >= 2)).toBe(true)
    })

    it('should find safe systems', async () => {
      const systemData: NewSystem = {
        name: 'Safe System',
        economyType: 'Trading' as EconomyType,
        economyStrength: 3 as EconomyStrength,
        galaxy: 'Euclid',
        conflictLevel: 0,
        isOutlawSystem: false,
      }

      const created = await systemRepository.create(systemData)
      createdSystems.push(created.id)

      const results = await systemRepository.findSafeSystems(50)
      expect(results.some(s => s.name === 'Safe System')).toBe(true)
      expect(results.every(s => s.isOutlawSystem === false)).toBe(true)
      expect(results.every(s => (s.conflictLevel || 1) <= 1)).toBe(true)
    })

    it('should search systems with complex filters', async () => {
      const systemData: NewSystem = {
        name: 'Complex Search System',
        economyType: 'Scientific' as EconomyType,
        economyStrength: 2 as EconomyStrength,
        galaxy: 'Euclid',
        region: 'TestRegion',
        conflictLevel: 1,
        hasSpaceStation: true,
        hasTradingPosts: true,
        isOutlawSystem: false,
      }

      const created = await systemRepository.create(systemData)
      createdSystems.push(created.id)

      const results = await systemRepository.searchSystems(
        {
          economyType: 'Scientific' as EconomyType,
          economyStrength: 2 as EconomyStrength,
          maxConflictLevel: 1,
          hasSpaceStation: true,
          isOutlawSystem: false,
          region: 'TestRegion',
        },
        { sortBy: 'name', sortOrder: 'asc' },
        { page: 1, pageSize: 10 }
      )

      expect(results.data.some(s => s.name === 'Complex Search System')).toBe(
        true
      )
      expect(results.pagination.page).toBe(1)
    })

    it('should find duplicate systems', async () => {
      const systemData1: NewSystem = {
        name: 'Duplicate System Name',
        economyType: 'Trading' as EconomyType,
        economyStrength: 2 as EconomyStrength,
        galaxy: 'Euclid',
      }

      const systemData2: NewSystem = {
        name: 'Duplicate System Name', // Same name
        economyType: 'Manufacturing' as EconomyType,
        economyStrength: 3 as EconomyStrength,
        galaxy: 'Eissentam',
      }

      const created1 = await systemRepository.create(systemData1)
      const created2 = await systemRepository.create(systemData2)
      createdSystems.push(created1.id, created2.id)

      const duplicates = await systemRepository.findDuplicates()
      const nameDuplicate = duplicates.find(
        d => d.type === 'name' && d.value === 'Duplicate System Name'
      )

      expect(nameDuplicate).toBeTruthy()
      expect(nameDuplicate?.systems).toHaveLength(2)
    })
  })

  describe('Model Conversion', () => {
    it('should convert database system to model', async () => {
      const systemData: NewSystem = {
        name: 'Model Test System',
        economyType: 'Trading' as EconomyType,
        economyStrength: 2 as EconomyStrength,
        galaxy: 'Euclid',
      }

      const created = await systemRepository.create(systemData)
      createdSystems.push(created.id)

      const model = systemRepository.toModel(created)
      expect(model).toBeDefined()
      expect(model.name).toBe('Model Test System')
    })

    it('should convert database systems to models', async () => {
      const systemData1: NewSystem = {
        name: 'Model Test System 1',
        economyType: 'Trading' as EconomyType,
        economyStrength: 2 as EconomyStrength,
        galaxy: 'Euclid',
      }

      const systemData2: NewSystem = {
        name: 'Model Test System 2',
        economyType: 'Manufacturing' as EconomyType,
        economyStrength: 3 as EconomyStrength,
        galaxy: 'Eissentam',
      }

      const created1 = await systemRepository.create(systemData1)
      const created2 = await systemRepository.create(systemData2)
      createdSystems.push(created1.id, created2.id)

      const systems = [created1, created2]
      const models = systemRepository.toModels(systems)

      expect(models).toHaveLength(2)
      expect(models[0].name).toBe('Model Test System 1')
      expect(models[1].name).toBe('Model Test System 2')
    })
  })
})
