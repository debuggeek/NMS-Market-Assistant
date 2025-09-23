import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { db } from '../../../src/server/db/connection'
import { systems } from '../../../src/server/db/schema'
import { validateNewSystem } from '../../../src/server/db/validation'
import { eq } from 'drizzle-orm'

describe('Systems Database Operations', () => {
  beforeEach(async () => {
    await db.delete(systems)
  })

  afterEach(async () => {
    await db.delete(systems)
  })

  describe('System Creation', () => {
    it('should create a new system with valid data', async () => {
      const systemData = {
        name: 'Drogradur',
        signalBoosterCoords: 'HUKYA:046A:0081:0D6D:0038',
        portalAddress: '204FFF046A81',
        galacticCoordX: 1130,
        galacticCoordY: -1,
        galacticCoordZ: 1133,
        economyType: 'Manufacturing' as const,
        economyStrength: 3,
        economyBuyModifier: -0.23,
        economySellModifier: 0.56,
        conflictLevel: 1,
        galaxy: 'Euclid',
      }

      const validatedData = validateNewSystem(systemData)
      const [result] = await db
        .insert(systems)
        .values(validatedData)
        .returning()

      expect(result).toBeDefined()
      expect(result.name).toBe('Drogradur')
      expect(result.economyType).toBe('Manufacturing')
      expect(result.economyStrength).toBe(3)
      expect(result.galaxy).toBe('Euclid')
      expect(result.isActive).toBe(true)
    })

    it('should set default values correctly', async () => {
      const minimalSystem = {
        name: 'Test System',
        economyType: 'Trading' as const,
        economyStrength: 2,
      }

      const [result] = await db
        .insert(systems)
        .values(validateNewSystem(minimalSystem))
        .returning()

      expect(result.galaxy).toBe('Euclid') // Default value
      expect(result.hasSpaceStation).toBe(true) // Default value
      expect(result.hasTradingPosts).toBe(true) // Default value
      expect(result.isOutlawSystem).toBe(false) // Default value
      expect(result.isActive).toBe(true) // Default value
    })
  })

  describe('System Validation', () => {
    it('should validate correct system data', () => {
      const validSystem = {
        name: 'Test System',
        economyType: 'Scientific' as const,
        economyStrength: 2,
        economyBuyModifier: -0.15,
        economySellModifier: 0.45,
      }

      expect(() => validateNewSystem(validSystem)).not.toThrow()
    })

    it('should reject invalid economy type', () => {
      const invalidSystem = {
        name: 'Invalid System',
        economyType: 'InvalidEconomy' as any,
        economyStrength: 2,
      }

      expect(() => validateNewSystem(invalidSystem)).toThrow()
    })

    it('should reject invalid economy strength', () => {
      const invalidSystem = {
        name: 'Invalid System',
        economyType: 'Trading' as const,
        economyStrength: 4, // Invalid: must be 1-3
      }

      expect(() => validateNewSystem(invalidSystem)).toThrow()
    })

    it('should reject invalid buy modifier', () => {
      const invalidSystem = {
        name: 'Invalid System',
        economyType: 'Trading' as const,
        economyStrength: 2,
        economyBuyModifier: -0.4, // Invalid: must be >= -0.30
      }

      expect(() => validateNewSystem(invalidSystem)).toThrow()
    })

    it('should reject invalid sell modifier', () => {
      const invalidSystem = {
        name: 'Invalid System',
        economyType: 'Trading' as const,
        economyStrength: 2,
        economySellModifier: 0.9, // Invalid: must be <= 0.80
      }

      expect(() => validateNewSystem(invalidSystem)).toThrow()
    })

    it('should validate signal booster coordinates format', () => {
      const validSystem = {
        name: 'Test System',
        signalBoosterCoords: 'HUKYA:046A:0081:0D6D:0038',
        economyType: 'Trading' as const,
        economyStrength: 2,
      }

      expect(() => validateNewSystem(validSystem)).not.toThrow()

      const invalidSystem = {
        name: 'Invalid System',
        signalBoosterCoords: 'INVALID:FORMAT',
        economyType: 'Trading' as const,
        economyStrength: 2,
      }

      expect(() => validateNewSystem(invalidSystem)).toThrow()
    })

    it('should validate portal address format', () => {
      const validSystem = {
        name: 'Test System',
        portalAddress: '204FFF046A81',
        economyType: 'Trading' as const,
        economyStrength: 2,
      }

      expect(() => validateNewSystem(validSystem)).not.toThrow()

      const invalidSystem = {
        name: 'Invalid System',
        portalAddress: 'INVALIDPORTAL',
        economyType: 'Trading' as const,
        economyStrength: 2,
      }

      expect(() => validateNewSystem(invalidSystem)).toThrow()
    })

    it('should validate galactic coordinate ranges', () => {
      const validSystem = {
        name: 'Test System',
        galacticCoordX: 1000,
        galacticCoordY: 50,
        galacticCoordZ: -1000,
        economyType: 'Trading' as const,
        economyStrength: 2,
      }

      expect(() => validateNewSystem(validSystem)).not.toThrow()

      // Test X coordinate out of range
      const invalidSystemX = {
        name: 'Invalid System',
        galacticCoordX: 3000, // Invalid: must be -2048 to 2047
        economyType: 'Trading' as const,
        economyStrength: 2,
      }

      expect(() => validateNewSystem(invalidSystemX)).toThrow()

      // Test Y coordinate out of range
      const invalidSystemY = {
        name: 'Invalid System',
        galacticCoordY: 200, // Invalid: must be -128 to 127
        economyType: 'Trading' as const,
        economyStrength: 2,
      }

      expect(() => validateNewSystem(invalidSystemY)).toThrow()
    })
  })

  describe('System Queries', () => {
    beforeEach(async () => {
      const testSystems = [
        {
          name: 'Trading Hub',
          economyType: 'Trading' as const,
          economyStrength: 3,
          economyBuyModifier: -0.25,
          economySellModifier: 0.7,
        },
        {
          name: 'Mining Colony',
          economyType: 'Mining' as const,
          economyStrength: 2,
          economyBuyModifier: -0.15,
          economySellModifier: 0.4,
        },
        {
          name: 'Research Station',
          economyType: 'Scientific' as const,
          economyStrength: 3,
          isOutlawSystem: true,
        },
        {
          name: 'Manufacturing Plant',
          economyType: 'Manufacturing' as const,
          economyStrength: 1,
          conflictLevel: 3,
        },
      ]

      for (const system of testSystems) {
        await db.insert(systems).values(validateNewSystem(system))
      }
    })

    it('should find systems by economy type', async () => {
      const tradingSystems = await db
        .select()
        .from(systems)
        .where(eq(systems.economyType, 'Trading'))

      expect(tradingSystems).toHaveLength(1)
      expect(tradingSystems[0].name).toBe('Trading Hub')
    })

    it('should find systems by economy strength', async () => {
      const strongEconomies = await db
        .select()
        .from(systems)
        .where(eq(systems.economyStrength, 3))

      expect(strongEconomies).toHaveLength(2)
    })

    it('should find outlaw systems', async () => {
      const outlawSystems = await db
        .select()
        .from(systems)
        .where(eq(systems.isOutlawSystem, true))

      expect(outlawSystems).toHaveLength(1)
      expect(outlawSystems[0].name).toBe('Research Station')
    })

    it('should find high conflict systems', async () => {
      const highConflictSystems = await db
        .select()
        .from(systems)
        .where(eq(systems.conflictLevel, 3))

      expect(highConflictSystems).toHaveLength(1)
      expect(highConflictSystems[0].name).toBe('Manufacturing Plant')
    })
  })

  describe('System Updates', () => {
    it('should update system economy data', async () => {
      const [originalSystem] = await db
        .insert(systems)
        .values(
          validateNewSystem({
            name: 'Test System',
            economyType: 'Trading' as const,
            economyStrength: 2,
          })
        )
        .returning()

      const updates = {
        economyBuyModifier: -0.2,
        economySellModifier: 0.6,
        notes: 'Updated with new pricing data',
      }

      await db
        .update(systems)
        .set(updates)
        .where(eq(systems.id, originalSystem.id))

      const [updatedSystem] = await db
        .select()
        .from(systems)
        .where(eq(systems.id, originalSystem.id))

      expect(updatedSystem.economyBuyModifier).toBe(-0.2)
      expect(updatedSystem.economySellModifier).toBe(0.6)
      expect(updatedSystem.notes).toBe('Updated with new pricing data')
    })
  })
})
