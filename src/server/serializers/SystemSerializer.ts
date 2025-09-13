import { System } from '../models/System';
import { SystemWithRelations } from '../services/RelationshipService';
import { 
  SystemResponse, 
  SystemSummaryResponse, 
  SystemWithPricesResponse,
  SystemDistanceResponse,
  CreateSystemRequest, 
  UpdateSystemRequest,
  EconomyStats,
  ConflictStats,
  GalaxyStats,
  CoordinateConversionResponse,
  GalacticCoordinates
} from '../dto/SystemDto';

export class SystemSerializer {
  /**
   * Convert System model to response DTO
   */
  static toResponse(system: System): SystemResponse {
    const coordinates = system.getAllCoordinates();
    const economyInfo = system.getEconomyDescription();
    const conflictInfo = system.getConflictDescription();

    return {
      id: system.id!,
      name: system.name,
      coordinates: {
        signalBooster: coordinates.signalBooster,
        portal: coordinates.portal,
        galactic: coordinates.galactic
      },
      economy: {
        type: economyInfo.type,
        strength: economyInfo.strength,
        buyModifier: economyInfo.buyModifier,
        sellModifier: economyInfo.sellModifier,
        description: economyInfo.description
      },
      conflict: {
        level: conflictInfo.level,
        name: conflictInfo.name,
        description: conflictInfo.description
      },
      galaxy: system.galaxy,
      region: system.region,
      discoveredBy: system.discoveredBy,
      isOutlawSystem: system.isOutlawSystem,
      hasSpaceStation: system.hasSpaceStation,
      hasTradingPosts: system.hasTradingPosts,
      tradingRating: system.getTradingRating(),
      isSuitableForTrading: system.isSuitableForTrading(),
      notes: system.notes,
      isActive: system.isActive,
      createdAt: system.createdAt?.toISOString(),
      updatedAt: system.updatedAt?.toISOString()
    };
  }

  /**
   * Convert System model to summary DTO (minimal data)
   */
  static toSummary(system: System): SystemSummaryResponse {
    return {
      id: system.id!,
      name: system.name,
      economyType: system.economyType,
      economyStrength: system.economyStrength,
      galaxy: system.galaxy,
      tradingRating: system.getTradingRating(),
      hasSpaceStation: system.hasSpaceStation
    };
  }

  /**
   * Convert SystemWithRelations to extended response DTO
   */
  static toWithPricesResponse(systemWithRelations: SystemWithRelations): SystemWithPricesResponse {
    const baseResponse = this.toResponse(systemWithRelations);
    
    const prices = systemWithRelations.prices?.map(price => ({
      id: price.id!,
      itemId: price.itemId,
      itemName: systemWithRelations.items?.find(i => i.id === price.itemId)?.name || 'Unknown',
      buyPrice: price.buyPrice,
      sellPrice: price.sellPrice,
      stationType: price.stationType,
      observedAt: price.observedAt.toISOString(),
      reliability: price.reliability
    })) || [];

    const priceStats = {
      totalItems: systemWithRelations.items?.length || 0,
      averagePriceReliability: systemWithRelations.prices?.length 
        ? Math.round(systemWithRelations.prices.reduce((sum, p) => sum + p.reliability, 0) / systemWithRelations.prices.length)
        : 0,
      mostTradedItems: systemWithRelations.topItems?.map(topItem => ({
        itemId: topItem.item.id!,
        itemName: topItem.item.name,
        priceCount: topItem.priceCount,
        avgBuyPrice: topItem.avgBuyPrice,
        avgSellPrice: topItem.avgSellPrice
      })) || []
    };

    return {
      ...baseResponse,
      prices,
      priceStats
    };
  }

  /**
   * Convert system with distance to response DTO
   */
  static toDistanceResponse(system: System, distance: number): SystemDistanceResponse {
    return {
      system: this.toSummary(system),
      distance
    };
  }

  /**
   * Convert multiple Systems to response DTOs
   */
  static toResponseArray(systems: System[]): SystemResponse[] {
    return systems.map(system => this.toResponse(system));
  }

  /**
   * Convert multiple Systems to summary DTOs
   */
  static toSummaryArray(systems: System[]): SystemSummaryResponse[] {
    return systems.map(system => this.toSummary(system));
  }

  /**
   * Convert create request DTO to System model data
   */
  static fromCreateRequest(dto: CreateSystemRequest): Parameters<typeof System.create>[0] {
    const data: Parameters<typeof System.create>[0] = {
      name: dto.name,
      economyType: dto.economyType,
      economyStrength: dto.economyStrength,
      economyBuyModifier: dto.economyBuyModifier,
      economySellModifier: dto.economySellModifier,
      conflictLevel: dto.conflictLevel,
      galaxy: dto.galaxy,
      region: dto.region,
      discoveredBy: dto.discoveredBy,
      isOutlawSystem: dto.isOutlawSystem,
      hasSpaceStation: dto.hasSpaceStation,
      hasTradingPosts: dto.hasTradingPosts,
      notes: dto.notes,
      isActive: true
    };

    // Handle coordinates
    if (dto.coordinates) {
      if (dto.coordinates.signalBoosterCoords) {
        data.signalBoosterCoords = dto.coordinates.signalBoosterCoords;
        // Try to parse galactic coordinates from signal booster
        const galactic = System.signalBoosterToGalactic(dto.coordinates.signalBoosterCoords);
        if (galactic) {
          data.galacticCoordX = galactic.x;
          data.galacticCoordY = galactic.y;
          data.galacticCoordZ = galactic.z;
        }
      }
      
      if (dto.coordinates.portalAddress) {
        data.portalAddress = dto.coordinates.portalAddress;
        // Try to parse galactic coordinates from portal address
        const parsed = System.parsePortalAddress(dto.coordinates.portalAddress);
        if (parsed) {
          data.galacticCoordX = parsed.coords.x;
          data.galacticCoordY = parsed.coords.y;
          data.galacticCoordZ = parsed.coords.z;
        }
      }
      
      if (dto.coordinates.galacticCoords) {
        data.galacticCoordX = dto.coordinates.galacticCoords.x;
        data.galacticCoordY = dto.coordinates.galacticCoords.y;
        data.galacticCoordZ = dto.coordinates.galacticCoords.z;
      }
    }

    return data;
  }

  /**
   * Convert update request DTO to partial System model data
   */
  static fromUpdateRequest(dto: UpdateSystemRequest): Partial<Parameters<typeof System.create>[0]> {
    const update: Partial<Parameters<typeof System.create>[0]> = {};
    
    if (dto.name !== undefined) update.name = dto.name;
    if (dto.economyType !== undefined) update.economyType = dto.economyType;
    if (dto.economyStrength !== undefined) update.economyStrength = dto.economyStrength;
    if (dto.economyBuyModifier !== undefined) update.economyBuyModifier = dto.economyBuyModifier;
    if (dto.economySellModifier !== undefined) update.economySellModifier = dto.economySellModifier;
    if (dto.conflictLevel !== undefined) update.conflictLevel = dto.conflictLevel;
    if (dto.galaxy !== undefined) update.galaxy = dto.galaxy;
    if (dto.region !== undefined) update.region = dto.region;
    if (dto.discoveredBy !== undefined) update.discoveredBy = dto.discoveredBy;
    if (dto.isOutlawSystem !== undefined) update.isOutlawSystem = dto.isOutlawSystem;
    if (dto.hasSpaceStation !== undefined) update.hasSpaceStation = dto.hasSpaceStation;
    if (dto.hasTradingPosts !== undefined) update.hasTradingPosts = dto.hasTradingPosts;
    if (dto.notes !== undefined) update.notes = dto.notes;

    // Handle coordinate updates
    if (dto.coordinates) {
      if (dto.coordinates.signalBoosterCoords) {
        update.signalBoosterCoords = dto.coordinates.signalBoosterCoords;
        const galactic = System.signalBoosterToGalactic(dto.coordinates.signalBoosterCoords);
        if (galactic) {
          update.galacticCoordX = galactic.x;
          update.galacticCoordY = galactic.y;
          update.galacticCoordZ = galactic.z;
        }
      }
      
      if (dto.coordinates.portalAddress) {
        update.portalAddress = dto.coordinates.portalAddress;
        const parsed = System.parsePortalAddress(dto.coordinates.portalAddress);
        if (parsed) {
          update.galacticCoordX = parsed.coords.x;
          update.galacticCoordY = parsed.coords.y;
          update.galacticCoordZ = parsed.coords.z;
        }
      }
      
      if (dto.coordinates.galacticCoords) {
        update.galacticCoordX = dto.coordinates.galacticCoords.x;
        update.galacticCoordY = dto.coordinates.galacticCoords.y;
        update.galacticCoordZ = dto.coordinates.galacticCoords.z;
      }
    }

    return update;
  }

  /**
   * Convert economy stats to response DTO
   */
  static toEconomyStatsResponse(stats: {
    economyType: string;
    totalSystems: number;
    averageStrength: number;
    strengthDistribution: { strength: number; count: number }[];
  }[]): EconomyStats[] {
    return stats.map(stat => ({
      economyType: stat.economyType,
      totalSystems: stat.totalSystems,
      averageStrength: stat.averageStrength,
      strengthDistribution: stat.strengthDistribution
    }));
  }

  /**
   * Convert conflict stats to response DTO
   */
  static toConflictStatsResponse(stats: {
    level: number;
    name: string;
    count: number;
    percentage: number;
  }[]): ConflictStats[] {
    return stats.map(stat => ({
      level: stat.level,
      name: stat.name,
      count: stat.count,
      percentage: stat.percentage
    }));
  }

  /**
   * Convert galaxy stats to response DTO
   */
  static toGalaxyStatsResponse(stats: {
    galaxy: string;
    systemCount: number;
    economyDistribution: { type: string; count: number }[];
    averageConflictLevel: number;
  }[]): GalaxyStats[] {
    return stats.map(stat => ({
      galaxy: stat.galaxy,
      systemCount: stat.systemCount,
      economyDistribution: stat.economyDistribution,
      averageConflictLevel: stat.averageConflictLevel
    }));
  }

  /**
   * Create coordinate conversion response
   */
  static toCoordinateConversionResponse(
    original: { format: string; coordinates: string },
    converted: { format: string; coordinates: string },
    galacticCoords: GalacticCoordinates
  ): CoordinateConversionResponse {
    return {
      original,
      converted,
      galacticCoords
    };
  }

  /**
   * Serialize System to JSON (for export/storage)
   */
  static toJson(system: System): string {
    return JSON.stringify(system.toJSON());
  }

  /**
   * Deserialize System from JSON
   */
  static fromJson(json: string): System {
    const data = JSON.parse(json);
    return System.fromJSON(data);
  }

  /**
   * Convert to CSV-friendly format
   */
  static toCsvRow(system: System): Record<string, any> {
    const coordinates = system.getAllCoordinates();
    const economyInfo = system.getEconomyDescription();
    const conflictInfo = system.getConflictDescription();

    return {
      id: system.id,
      name: system.name,
      signalBoosterCoords: coordinates.signalBooster || '',
      portalAddress: coordinates.portal || '',
      galacticCoordX: coordinates.galactic?.x || '',
      galacticCoordY: coordinates.galactic?.y || '',
      galacticCoordZ: coordinates.galactic?.z || '',
      economyType: system.economyType,
      economyStrength: system.economyStrength,
      economyStrengthName: economyInfo.strength,
      economyBuyModifier: economyInfo.buyModifier,
      economySellModifier: economyInfo.sellModifier,
      conflictLevel: system.conflictLevel || 0,
      conflictName: conflictInfo.name,
      galaxy: system.galaxy,
      region: system.region || '',
      discoveredBy: system.discoveredBy || '',
      isOutlawSystem: system.isOutlawSystem,
      hasSpaceStation: system.hasSpaceStation,
      hasTradingPosts: system.hasTradingPosts,
      tradingRating: system.getTradingRating(),
      notes: system.notes || '',
      isActive: system.isActive,
      createdAt: system.createdAt?.toISOString() || '',
      updatedAt: system.updatedAt?.toISOString() || ''
    };
  }

  /**
   * Convert CSV row to System creation data
   */
  static fromCsvRow(row: Record<string, any>): Parameters<typeof System.create>[0] {
    const data: Parameters<typeof System.create>[0] = {
      name: String(row.name),
      economyType: String(row.economyType) as any,
      economyStrength: parseInt(row.economyStrength) || 1,
      economyBuyModifier: row.economyBuyModifier ? parseFloat(row.economyBuyModifier) : undefined,
      economySellModifier: row.economySellModifier ? parseFloat(row.economySellModifier) : undefined,
      conflictLevel: parseInt(row.conflictLevel) || 0,
      galaxy: String(row.galaxy) || 'Euclid',
      region: row.region ? String(row.region) : undefined,
      discoveredBy: row.discoveredBy ? String(row.discoveredBy) : undefined,
      isOutlawSystem: Boolean(row.isOutlawSystem),
      hasSpaceStation: Boolean(row.hasSpaceStation !== undefined ? row.hasSpaceStation : true),
      hasTradingPosts: Boolean(row.hasTradingPosts !== undefined ? row.hasTradingPosts : true),
      notes: row.notes ? String(row.notes) : undefined,
      isActive: Boolean(row.isActive !== undefined ? row.isActive : true)
    };

    // Handle coordinates
    if (row.signalBoosterCoords) {
      data.signalBoosterCoords = String(row.signalBoosterCoords);
    }
    if (row.portalAddress) {
      data.portalAddress = String(row.portalAddress);
    }
    if (row.galacticCoordX && row.galacticCoordY && row.galacticCoordZ) {
      data.galacticCoordX = parseInt(row.galacticCoordX);
      data.galacticCoordY = parseInt(row.galacticCoordY);
      data.galacticCoordZ = parseInt(row.galacticCoordZ);
    }

    return data;
  }

  /**
   * Bulk serialize systems for API responses
   */
  static bulkToResponse(systems: System[], format: 'full' | 'summary' = 'full'): SystemResponse[] | SystemSummaryResponse[] {
    if (format === 'summary') {
      return this.toSummaryArray(systems);
    }
    return this.toResponseArray(systems);
  }
}