import { SystemRepository } from '../repositories/SystemRepository';
import { PriceRepository } from '../repositories/PriceRepository';
import { ItemRepository } from '../repositories/ItemRepository';
import { RouteBookmarkRepository } from '../repositories/RouteBookmarkRepository';
import { System } from '../models/System';
import { Price } from '../models/Price';
import { Item } from '../models/Item';
import { RouteBookmark } from '../db/schema';

export interface RouteParameters {
  maxDistance?: number;
  cargoCapacity?: number;
  minProfitMargin?: number;
  maxJumps?: number;
  startSystemId?: number;
  targetItemIds?: number[];
  economyTypes?: string[];
  avoidOutlawSystems?: boolean;
  maxConflictLevel?: number;
}

export interface SingleHopRoute {
  routeId: string;
  buySystem: System;
  sellSystem: System;
  item: Item;
  buyPrice: Price;
  sellPrice: Price;
  distance: number;
  profitPerUnit: number;
  profitMargin: number;
  totalProfit: number;
  maxQuantity: number;
  efficiency: number;
  estimatedTravelTime: number;
  reliability: number;
  risk: 'low' | 'medium' | 'high';
}

export interface MultiHopRoute {
  routeId: string;
  legs: SingleHopRoute[];
  totalDistance: number;
  totalProfit: number;
  totalTime: number;
  efficiency: number;
  complexity: number;
  reliability: number;
}

export interface RouteRecommendation {
  route: SingleHopRoute | MultiHopRoute;
  type: 'single-hop' | 'multi-hop';
  score: number;
  reasons: string[];
  warnings: string[];
}

export class TradeRouteService {
  constructor(
    private _systemRepository: SystemRepository,
    private _priceRepository: PriceRepository,
    private _itemRepository: ItemRepository,
    private _bookmarkRepository?: RouteBookmarkRepository
  ) {}

  /**
   * Calculate single-hop trade routes
   */
  async calculateSingleHopRoutes(
    parameters: RouteParameters = {}
  ): Promise<SingleHopRoute[]> {
    try {
      const {
        maxDistance = 1000,
        cargoCapacity = 1000,
        minProfitMargin = 15,
        startSystemId,
        targetItemIds,
        economyTypes,
        avoidOutlawSystems = true,
        maxConflictLevel = 2
      } = parameters;

      // Get trade opportunities from price repository
      const opportunities = await this.priceRepository.findTradeOpportunities(
        maxDistance,
        minProfitMargin,
        100 // Get more opportunities to filter and rank
      );

      const routes: SingleHopRoute[] = [];

      for (const opportunity of opportunities) {
        try {
          // Get full system and item data
          const [buySystem, sellSystem, item] = await Promise.all([
            this.systemRepository.findById(opportunity.buySystem.id),
            this.systemRepository.findById(opportunity.sellSystem.id),
            this.itemRepository.findById(opportunity.item.id)
          ]);

          if (!buySystem || !sellSystem || !item) continue;

          // Apply additional filters
          if (startSystemId && buySystem.id !== startSystemId) continue;

          if (targetItemIds && !targetItemIds.includes(item.id!)) continue;

          if (economyTypes && economyTypes.length > 0) {
            if (!economyTypes.includes(buySystem.economyType) &&
                !economyTypes.includes(sellSystem.economyType)) continue;
          }

          if (avoidOutlawSystems && (buySystem.isOutlawSystem || sellSystem.isOutlawSystem)) {
            continue;
          }

          if (maxConflictLevel !== undefined) {
            const buyConflict = buySystem.conflictLevel ?? 1;
            const sellConflict = sellSystem.conflictLevel ?? 1;
            if (buyConflict > maxConflictLevel || sellConflict > maxConflictLevel) continue;
          }

          // Calculate distance using System model method
          const distance = buySystem.calculateDistanceTo(sellSystem) ?? 0;
          if (distance > maxDistance) continue;

          // Get latest prices for detailed calculations
          const [buyPrices, sellPrices] = await Promise.all([
            this.priceRepository.findByItemAndSystem(item.id!, buySystem.id!),
            this.priceRepository.findByItemAndSystem(item.id!, sellSystem.id!)
          ]);

          if (!buyPrices.length || !sellPrices.length) continue;

          // Use most recent, reliable prices
          const buyPrice = this.selectBestPrice(buyPrices, 'buy');
          const sellPrice = this.selectBestPrice(sellPrices, 'sell');

          if (!buyPrice || !sellPrice) continue;

          // Calculate profit analysis using Price model method
          const profitAnalysis = buyPrice.calculateProfitWith(sellPrice, cargoCapacity);
          if (!profitAnalysis) continue;

          // Calculate route efficiency (profit per light year)
          const efficiency = distance > 0 ? profitAnalysis.totalProfit / distance : 0;

          // Estimate travel time (rough calculation: 1 light year = 4 seconds)
          const estimatedTravelTime = distance * 4; // seconds

          // Calculate reliability score
          const reliability = (buyPrice.reliability + sellPrice.reliability) / 2;

          // Determine risk level
          const risk = this.calculateRisk(buySystem, sellSystem, reliability);

          const route: SingleHopRoute = {
            routeId: `single-${buySystem.id}-${sellSystem.id}-${item.id}`,
            buySystem: buySystem,
            sellSystem: sellSystem,
            item: item,
            buyPrice: buyPrice,
            sellPrice: sellPrice,
            distance: distance,
            profitPerUnit: profitAnalysis.profitPerUnit,
            profitMargin: profitAnalysis.profitMargin,
            totalProfit: profitAnalysis.totalProfit,
            maxQuantity: profitAnalysis.maxQuantity,
            efficiency: efficiency,
            estimatedTravelTime: estimatedTravelTime,
            reliability: reliability,
            risk: risk
          };

          routes.push(route);

        } catch (error) {
          console.error(`Error processing trade opportunity:`, error);
          continue;
        }
      }

      // Sort routes by efficiency and profitability
      return routes.sort((a, b) => {
        // Primary sort: efficiency (profit per light year)
        if (Math.abs(b.efficiency - a.efficiency) > 0.1) {
          return b.efficiency - a.efficiency;
        }
        // Secondary sort: total profit
        if (Math.abs(b.totalProfit - a.totalProfit) > 1000) {
          return b.totalProfit - a.totalProfit;
        }
        // Tertiary sort: reliability
        return b.reliability - a.reliability;
      });

    } catch (error) {
      console.error('Error calculating single-hop routes:', error);
      throw new Error('Failed to calculate single-hop routes');
    }
  }

  /**
   * Select the best price from available prices
   */
  private selectBestPrice(prices: Price[], type: 'buy' | 'sell'): Price | null {
    if (!prices.length) return null;

    // Filter for relevant price type
    const relevantPrices = prices.filter(price =>
      type === 'buy' ? price.buyPrice !== undefined : price.sellPrice !== undefined
    );

    if (!relevantPrices.length) return null;

    // Sort by reliability and freshness
    relevantPrices.sort((a, b) => {
      // Primary: reliability
      if (Math.abs(b.reliability - a.reliability) > 5) {
        return b.reliability - a.reliability;
      }
      // Secondary: freshness (more recent is better)
      return b.observedAt.getTime() - a.observedAt.getTime();
    });

    return relevantPrices[0];
  }

  /**
   * Calculate risk level for a route
   */
  private calculateRisk(buySystem: System, sellSystem: System, reliability: number): 'low' | 'medium' | 'high' {
    let riskScore = 0;

    // Outlaw systems increase risk
    if (buySystem.isOutlawSystem || sellSystem.isOutlawSystem) riskScore += 30;

    // High conflict systems increase risk
    const maxConflict = Math.max(buySystem.conflictLevel ?? 1, sellSystem.conflictLevel ?? 1);
    riskScore += maxConflict * 10;

    // Low reliability increases risk
    if (reliability < 70) riskScore += 20;
    if (reliability < 50) riskScore += 20;

    // No space stations increases risk
    if (!buySystem.hasSpaceStation || !sellSystem.hasSpaceStation) riskScore += 15;

    if (riskScore >= 50) return 'high';
    if (riskScore >= 25) return 'medium';
    return 'low';
  }

  /**
   * Generate route recommendations based on parameters
   */
  async recommendRoutes(
    parameters: RouteParameters = {},
    limit: number = 10
  ): Promise<RouteRecommendation[]> {
    try {
      // Start with single-hop routes
      const singleHopRoutes = await this.calculateSingleHopRoutes(parameters);

      const recommendations: RouteRecommendation[] = [];

      for (const route of singleHopRoutes.slice(0, limit)) {
        const reasons: string[] = [];
        const warnings: string[] = [];

        // Generate reasons for recommendation
        if (route.profitMargin > 50) {
          reasons.push(`Excellent profit margin of ${route.profitMargin.toFixed(1)}%`);
        } else if (route.profitMargin > 25) {
          reasons.push(`Good profit margin of ${route.profitMargin.toFixed(1)}%`);
        }

        if (route.efficiency > 1000) {
          reasons.push(`High efficiency: ${route.efficiency.toFixed(0)} units profit per light year`);
        }

        if (route.reliability > 85) {
          reasons.push(`High data reliability (${route.reliability.toFixed(0)}%)`);
        }

        if (route.distance < 100) {
          reasons.push(`Short distance: only ${route.distance.toFixed(1)} light years`);
        }

        // Generate warnings
        if (route.risk === 'high') {
          warnings.push('High risk route - contains outlaw or high-conflict systems');
        } else if (route.risk === 'medium') {
          warnings.push('Moderate risk - check system safety before traveling');
        }

        if (route.reliability < 70) {
          warnings.push('Price data may be outdated - verify prices before trading');
        }

        if (!route.buySystem.hasSpaceStation || !route.sellSystem.hasSpaceStation) {
          warnings.push('One or more systems lack space stations - trading posts only');
        }

        // Calculate recommendation score
        let score = 0;
        score += Math.min(route.profitMargin, 100); // Profit margin contribution (0-100)
        score += Math.min(route.efficiency / 100, 50); // Efficiency contribution (0-50)
        score += Math.min(route.reliability / 2, 50); // Reliability contribution (0-50)
        score -= route.risk === 'high' ? 30 : route.risk === 'medium' ? 15 : 0; // Risk penalty

        recommendations.push({
          route: route,
          type: 'single-hop',
          score: Math.max(0, score),
          reasons,
          warnings
        });
      }

      // Sort by recommendation score
      return recommendations.sort((a, b) => b.score - a.score);

    } catch (error) {
      console.error('Error generating route recommendations:', error);
      throw new Error('Failed to generate route recommendations');
    }
  }

  /**
   * Calculate route efficiency score
   */
  calculateRouteEfficiency(route: SingleHopRoute): number {
    // Consider profit per unit distance, time efficiency, and risk
    const baseEfficiency = route.distance > 0 ? route.totalProfit / route.distance : 0;
    const timeEfficiency = route.estimatedTravelTime > 0 ? route.totalProfit / (route.estimatedTravelTime / 60) : 0; // profit per minute
    const reliabilityFactor = route.reliability / 100;
    const riskPenalty = route.risk === 'high' ? 0.5 : route.risk === 'medium' ? 0.8 : 1.0;

    return (baseEfficiency * 0.4 + timeEfficiency * 0.4 + route.profitMargin * 0.2) * reliabilityFactor * riskPenalty;
  }

  /**
   * Find routes from a specific starting system
   */
  async findRoutesFromSystem(
    systemId: number,
    parameters: RouteParameters = {}
  ): Promise<SingleHopRoute[]> {
    return this.calculateSingleHopRoutes({
      ...parameters,
      startSystemId: systemId
    });
  }

  /**
   * Find routes for specific items
   */
  async findRoutesForItems(
    itemIds: number[],
    parameters: RouteParameters = {}
  ): Promise<SingleHopRoute[]> {
    return this.calculateSingleHopRoutes({
      ...parameters,
      targetItemIds: itemIds
    });
  }

  /**
   * Calculate multi-hop trade routes (trade chains)
   */
  async calculateMultiHopRoutes(
    parameters: RouteParameters = {}
  ): Promise<MultiHopRoute[]> {
    try {
      const {
        maxDistance = 1000,
        cargoCapacity = 1000,
        minProfitMargin = 15,
        maxJumps = 3,
        startSystemId,
        economyTypes,
        avoidOutlawSystems = true,
        maxConflictLevel = 2
      } = parameters;

      // Start by getting all viable single-hop routes
      const singleHopRoutes = await this.calculateSingleHopRoutes({
        maxDistance: maxDistance * 2, // Allow longer individual legs for multi-hop
        cargoCapacity,
        minProfitMargin: minProfitMargin * 0.5, // Lower profit margin threshold for individual legs
        startSystemId,
        economyTypes,
        avoidOutlawSystems,
        maxConflictLevel
      });

      if (singleHopRoutes.length < 2) {
        return []; // Need at least 2 routes to make a multi-hop route
      }

      const multiHopRoutes: MultiHopRoute[] = [];

      // Generate 2-hop routes
      const twoHopRoutes = await this.generateTwoHopRoutes(
        singleHopRoutes,
        maxDistance,
        cargoCapacity
      );
      multiHopRoutes.push(...twoHopRoutes);

      // Generate 3+ hop routes if requested
      if (maxJumps >= 3) {
        const threeHopRoutes = await this.generateThreeHopRoutes(
          singleHopRoutes,
          twoHopRoutes,
          maxDistance,
          cargoCapacity
        );
        multiHopRoutes.push(...threeHopRoutes);
      }

      // Sort multi-hop routes by efficiency and total profit
      return multiHopRoutes.sort((a, b) => {
        // Primary sort: efficiency (total profit per total distance)
        if (Math.abs(b.efficiency - a.efficiency) > 0.1) {
          return b.efficiency - a.efficiency;
        }
        // Secondary sort: total profit
        return b.totalProfit - a.totalProfit;
      }).slice(0, 50); // Limit to top 50 routes

    } catch (error) {
      console.error('Error calculating multi-hop routes:', error);
      throw new Error('Failed to calculate multi-hop routes');
    }
  }

  /**
   * Generate 2-hop trade routes
   */
  private async generateTwoHopRoutes(
    singleHopRoutes: SingleHopRoute[],
    maxDistance: number,
    cargoCapacity: number
  ): Promise<MultiHopRoute[]> {
    const twoHopRoutes: MultiHopRoute[] = [];

    // Group routes by sell system to find potential connections
    const routesBySellSystem = new Map<number, SingleHopRoute[]>();
    for (const route of singleHopRoutes) {
      const systemId = route.sellSystem.id!;
      if (!routesBySellSystem.has(systemId)) {
        routesBySellSystem.set(systemId, []);
      }
      routesBySellSystem.get(systemId)!.push(route);
    }

    for (const firstLeg of singleHopRoutes) {
      const sellSystemId = firstLeg.sellSystem.id!;

      // Find routes that start from where the first leg ends
      const potentialSecondLegs = singleHopRoutes.filter(route =>
        route.buySystem.id === sellSystemId &&
        route.item.id !== firstLeg.item.id // Different item for second leg
      );

      for (const secondLeg of potentialSecondLegs) {
        try {
          // Calculate total distance
          const totalDistance = firstLeg.distance + secondLeg.distance;
          if (totalDistance > maxDistance) continue;

          // Check if we can carry both items (simplified cargo constraint)
          const firstLegQuantity = Math.min(firstLeg.maxQuantity, cargoCapacity);
          const availableCargoForSecond = cargoCapacity - firstLegQuantity;
          if (availableCargoForSecond <= 0) continue;

          const secondLegQuantity = Math.min(secondLeg.maxQuantity, availableCargoForSecond);

          // Calculate combined profit
          const firstLegProfit = firstLeg.profitPerUnit * firstLegQuantity;
          const secondLegProfit = secondLeg.profitPerUnit * secondLegQuantity;
          const totalProfit = firstLegProfit + secondLegProfit;

          // Calculate total time
          const totalTime = firstLeg.estimatedTravelTime + secondLeg.estimatedTravelTime;

          // Calculate efficiency
          const efficiency = totalDistance > 0 ? totalProfit / totalDistance : 0;

          // Calculate complexity (simple metric based on number of systems and items)
          const complexity = 2 + (new Set([
            firstLeg.buySystem.id,
            firstLeg.sellSystem.id,
            secondLeg.sellSystem.id
          ]).size * 0.5);

          // Calculate combined reliability
          const reliability = (firstLeg.reliability + secondLeg.reliability) / 2;

          // Adjust quantities for legs
          const adjustedFirstLeg = { ...firstLeg, maxQuantity: firstLegQuantity };
          const adjustedSecondLeg = { ...secondLeg, maxQuantity: secondLegQuantity };

          const multiHopRoute: MultiHopRoute = {
            routeId: `multi-${firstLeg.routeId}-${secondLeg.routeId}`,
            legs: [adjustedFirstLeg, adjustedSecondLeg],
            totalDistance,
            totalProfit,
            totalTime,
            efficiency,
            complexity,
            reliability
          };

          twoHopRoutes.push(multiHopRoute);

        } catch (error) {
          console.error('Error creating 2-hop route:', error);
          continue;
        }
      }
    }

    return twoHopRoutes;
  }

  /**
   * Generate 3-hop trade routes
   */
  private async generateThreeHopRoutes(
    singleHopRoutes: SingleHopRoute[],
    twoHopRoutes: MultiHopRoute[],
    maxDistance: number,
    cargoCapacity: number
  ): Promise<MultiHopRoute[]> {
    const threeHopRoutes: MultiHopRoute[] = [];

    for (const twoHopRoute of twoHopRoutes.slice(0, 20)) { // Limit to top 20 2-hop routes
      const lastLeg = twoHopRoute.legs[twoHopRoute.legs.length - 1];
      const lastSystemId = lastLeg.sellSystem.id!;

      // Find potential third legs
      const potentialThirdLegs = singleHopRoutes.filter(route =>
        route.buySystem.id === lastSystemId &&
        !twoHopRoute.legs.some(leg => leg.item.id === route.item.id) // Different item
      );

      for (const thirdLeg of potentialThirdLegs) {
        try {
          const totalDistance = twoHopRoute.totalDistance + thirdLeg.distance;
          if (totalDistance > maxDistance) continue;

          // Simplified cargo calculation for 3 legs
          const totalItemsNeeded = twoHopRoute.legs.reduce((sum, leg) => sum + leg.maxQuantity, 0);
          const availableCargoForThird = cargoCapacity - totalItemsNeeded;
          if (availableCargoForThird <= 0) continue;

          const thirdLegQuantity = Math.min(thirdLeg.maxQuantity, availableCargoForThird);
          const thirdLegProfit = thirdLeg.profitPerUnit * thirdLegQuantity;

          const totalProfit = twoHopRoute.totalProfit + thirdLegProfit;
          const totalTime = twoHopRoute.totalTime + thirdLeg.estimatedTravelTime;
          const efficiency = totalDistance > 0 ? totalProfit / totalDistance : 0;

          // Increase complexity for 3-hop routes
          const complexity = twoHopRoute.complexity + 1;

          // Combined reliability
          const reliability = (twoHopRoute.reliability + thirdLeg.reliability) / 2;

          const adjustedThirdLeg = { ...thirdLeg, maxQuantity: thirdLegQuantity };

          const threeHopRoute: MultiHopRoute = {
            routeId: `multi-${twoHopRoute.routeId}-${thirdLeg.routeId}`,
            legs: [...twoHopRoute.legs, adjustedThirdLeg],
            totalDistance,
            totalProfit,
            totalTime,
            efficiency,
            complexity,
            reliability
          };

          threeHopRoutes.push(threeHopRoute);

        } catch (error) {
          console.error('Error creating 3-hop route:', error);
          continue;
        }
      }
    }

    return threeHopRoutes;
  }

  /**
   * Generate comprehensive route recommendations including both single and multi-hop
   */
  async recommendAllRoutes(
    parameters: RouteParameters = {},
    limit: number = 10
  ): Promise<RouteRecommendation[]> {
    try {
      const recommendations: RouteRecommendation[] = [];

      // Get single-hop recommendations
      const singleHopRecommendations = await this.recommendRoutes(parameters, limit);
      recommendations.push(...singleHopRecommendations);

      // Get multi-hop routes if requested
      const maxJumps = parameters.maxJumps ?? 1;
      if (maxJumps > 1) {
        const multiHopRoutes = await this.calculateMultiHopRoutes(parameters);

        for (const multiRoute of multiHopRoutes.slice(0, limit)) {
          const reasons: string[] = [];
          const warnings: string[] = [];

          // Generate reasons for multi-hop routes
          if (multiRoute.totalProfit > 50000) {
            reasons.push(`High total profit: ${multiRoute.totalProfit.toFixed(0)} units`);
          }

          if (multiRoute.efficiency > 500) {
            reasons.push(`Good efficiency: ${multiRoute.efficiency.toFixed(0)} units profit per light year`);
          }

          if (multiRoute.legs.length <= 2) {
            reasons.push(`Simple ${multiRoute.legs.length}-hop route`);
          } else {
            reasons.push(`Complex ${multiRoute.legs.length}-hop route with high potential profit`);
          }

          // Generate warnings for multi-hop routes
          if (multiRoute.complexity > 4) {
            warnings.push('Complex route requiring careful inventory management');
          }

          if (multiRoute.reliability < 70) {
            warnings.push('Some price data may be outdated - verify all prices');
          }

          if (multiRoute.totalDistance > 500) {
            warnings.push('Long route - consider fuel and time requirements');
          }

          const avgRisk = this.calculateAverageRisk(multiRoute.legs);
          if (avgRisk === 'high') {
            warnings.push('Route contains high-risk systems');
          }

          // Calculate recommendation score for multi-hop routes
          let score = 0;
          score += Math.min(multiRoute.totalProfit / 1000, 100); // Profit contribution
          score += Math.min(multiRoute.efficiency / 10, 50); // Efficiency contribution
          score += Math.min(multiRoute.reliability / 2, 50); // Reliability contribution
          score -= (multiRoute.complexity - 1) * 10; // Complexity penalty
          score -= multiRoute.legs.length > 2 ? 20 : 0; // Multi-hop complexity penalty

          recommendations.push({
            route: multiRoute,
            type: 'multi-hop',
            score: Math.max(0, score),
            reasons,
            warnings
          });
        }
      }

      // Sort all recommendations by score
      return recommendations
        .sort((a, b) => b.score - a.score)
        .slice(0, limit);

    } catch (error) {
      console.error('Error generating all route recommendations:', error);
      throw new Error('Failed to generate route recommendations');
    }
  }

  /**
   * Calculate average risk across route legs
   */
  private calculateAverageRisk(legs: SingleHopRoute[]): 'low' | 'medium' | 'high' {
    const riskValues = legs.map(leg =>
      leg.risk === 'high' ? 3 : leg.risk === 'medium' ? 2 : 1
    );
    const avgRisk = riskValues.reduce((sum, val) => sum + val, 0) / riskValues.length;

    if (avgRisk >= 2.5) return 'high';
    if (avgRisk >= 1.5) return 'medium';
    return 'low';
  }

  /**
   * Bookmark a single-hop route
   */
  async bookmarkSingleHopRoute(
    route: SingleHopRoute,
    bookmarkData: {
      name: string;
      description?: string;
      tags?: string[];
    },
    userId?: string,
    sessionId?: string
  ): Promise<RouteBookmark | null> {
    if (!this.bookmarkRepository) {
      throw new Error('Bookmark repository not available');
    }

    try {
      return await this.bookmarkRepository.createBookmark({
        routeId: route.routeId,
        routeType: 'single-hop',
        name: bookmarkData.name,
        description: bookmarkData.description,
        tags: bookmarkData.tags,
        startSystemId: route.buySystem.id!,
        endSystemId: route.sellSystem.id!,
        itemIds: [route.item.id!],
        totalProfit: route.totalProfit,
        totalDistance: route.distance,
        efficiency: route.efficiency,
        estimatedTravelTime: route.estimatedTravelTime,
        cargoCapacity: route.maxQuantity, // Use maxQuantity as cargo capacity estimate
        maxJumps: 1,
        riskLevel: route.risk
      }, userId, sessionId);
    } catch (error) {
      console.error('Error bookmarking single-hop route:', error);
      return null;
    }
  }

  /**
   * Bookmark a multi-hop route
   */
  async bookmarkMultiHopRoute(
    route: MultiHopRoute,
    bookmarkData: {
      name: string;
      description?: string;
      tags?: string[];
    },
    userId?: string,
    sessionId?: string
  ): Promise<RouteBookmark | null> {
    if (!this.bookmarkRepository) {
      throw new Error('Bookmark repository not available');
    }

    try {
      const startSystemId = route.legs[0].buySystem.id!;
      const endSystemId = route.legs[route.legs.length - 1].sellSystem.id!;
      const itemIds = route.legs.map(leg => leg.item.id!);
      const avgCargoCapacity = Math.round(
        route.legs.reduce((sum, leg) => sum + leg.maxQuantity, 0) / route.legs.length
      );

      return await this.bookmarkRepository.createBookmark({
        routeId: route.routeId,
        routeType: 'multi-hop',
        name: bookmarkData.name,
        description: bookmarkData.description,
        tags: bookmarkData.tags,
        startSystemId,
        endSystemId,
        itemIds,
        totalProfit: route.totalProfit,
        totalDistance: route.totalDistance,
        efficiency: route.efficiency,
        estimatedTravelTime: route.totalTime,
        cargoCapacity: avgCargoCapacity,
        maxJumps: route.legs.length,
        riskLevel: this.calculateAverageRisk(route.legs)
      }, userId, sessionId);
    } catch (error) {
      console.error('Error bookmarking multi-hop route:', error);
      return null;
    }
  }

  /**
   * Get bookmarked routes
   */
  async getBookmarkedRoutes(
    userId?: string,
    sessionId?: string,
    options: {
      searchOptions?: any;
      sortOptions?: any;
      paginationOptions?: any;
    } = {}
  ): Promise<any> {
    if (!this.bookmarkRepository) {
      throw new Error('Bookmark repository not available');
    }

    return await this.bookmarkRepository.findBookmarksWithDetails(
      options.searchOptions,
      options.sortOptions,
      options.paginationOptions
    );
  }

  /**
   * Get bookmark statistics
   */
  async getBookmarkStats(userId?: string, sessionId?: string): Promise<any> {
    if (!this.bookmarkRepository) {
      throw new Error('Bookmark repository not available');
    }

    return await this.bookmarkRepository.getBookmarkStats(userId, sessionId);
  }

  /**
   * Use a bookmarked route (record usage)
   */
  async useBookmarkedRoute(bookmarkId: number): Promise<RouteBookmark | null> {
    if (!this.bookmarkRepository) {
      throw new Error('Bookmark repository not available');
    }

    return await this.bookmarkRepository.recordUsage(bookmarkId);
  }

  /**
   * Toggle favorite status of a bookmark
   */
  async toggleBookmarkFavorite(bookmarkId: number): Promise<RouteBookmark | null> {
    if (!this.bookmarkRepository) {
      throw new Error('Bookmark repository not available');
    }

    return await this.bookmarkRepository.toggleFavorite(bookmarkId);
  }

  /**
   * Add a note to a bookmarked route
   */
  async addBookmarkNote(
    bookmarkId: number,
    noteData: {
      title: string;
      content: string;
      noteType: 'general' | 'profit' | 'warning' | 'route_change';
    }
  ): Promise<any> {
    if (!this.bookmarkRepository) {
      throw new Error('Bookmark repository not available');
    }

    return await this.bookmarkRepository.addNote(bookmarkId, noteData);
  }

  /**
   * Get notes for a bookmarked route
   */
  async getBookmarkNotes(bookmarkId: number): Promise<any[]> {
    if (!this.bookmarkRepository) {
      throw new Error('Bookmark repository not available');
    }

    return await this.bookmarkRepository.getNotes(bookmarkId);
  }
}