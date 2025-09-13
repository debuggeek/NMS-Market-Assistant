# No Man's Sky Market Mechanics Research - Task 1.1

## Executive Summary

This document presents comprehensive research findings on No Man's Sky market mechanics and data requirements, completed as Task 1.1 of the development plan. The research covers economy systems, trading mechanics, item categorization, price fluctuations, coordinate systems, save file structure, and existing community tools.

## 1. Economy System Mechanics

### 1.1 Economy Types & Strength

No Man's Sky features **7 distinct economy types**, each with 3 strength levels (Weak/Average/Strong):

#### Economy Types:
1. **Trading** - Core commerce systems
2. **Manufacturing** - Industrial production (Gears icon)
3. **Mining** - Resource extraction and ore processing  
4. **Scientific** - Research and experimental (Beaker icon)
5. **Advanced Materials** - Material fusion and processing (DNA icon)
6. **Technology** - High-tech systems (Light Blue icon)
7. **Power Generation** - Energy systems (Voltage Box icon)

#### Economy Strength Impact:
- **Strong (3 stars)**: All 5 trade tiers available, highest quantities
- **Average (2 stars)**: Limited selection, medium quantities  
- **Weak (1 star)**: Minimal selection, low quantities
- **Outlaw Systems**: Special "Black Market" economy with smuggled goods

### 1.2 Trade Route Mechanics

**Two Primary Trade Cycles:**
- **Route A**: Scientific → Trading → Advanced Materials → Scientific
- **Route B**: Mining → Manufacturing → Technology → Power Generation → Mining

**Trade Routes** are optimized paths through star systems based on trade commodity economics, where supply purchased at one system is sold for high profit in the next.

## 2. Item Categories & Rarity Tiers

### 2.1 Tradeable Goods Hierarchy

**5-Tier Rarity System** based on system wealth:

| Tier | Base Value | Availability | Modifier Effect |
|------|------------|--------------|-----------------|
| 1st (Highest) | 50,000 units | High wealth only | ~20% |
| 2nd | 30,000 units | High + some medium | ~40% |
| 3rd | 15,000 units | Medium + High | ~60% |
| 4th | 6,000 units | All + some low | ~80% |
| 5th (Common) | 1,000 units | All systems | ~100% |

### 2.2 Special Item Categories

- **High-Value Crafted**: Stasis Devices, Fusion Ignitors (15.6M+ units)
- **Smuggled Goods**: Outlaw system exclusives
- **Consumables**: 200+ edible products
- **Raw Materials**: Basic resources and elements
- **Crafted Products**: Player-manufactured items

## 3. Price Fluctuation Patterns

### 3.1 Price Modifier System

Every economy has **two price modifiers**:
- **Buy Modifier**: Negative percentage (discount when buying)
- **Sell Modifier**: Positive percentage (markup when selling)

### 3.2 Optimal Trading Ranges

**Best Buy Systems**: -20% to -30% modifiers (maximum -30%)
**Best Sell Systems**: +50% to +80% modifiers (target +80%)

### 3.3 Trading Location Impact

**Trading Posts vs Space Stations**:
- Trading Posts: ~12.5% better buy prices, ~12.5% better sell prices
- **Total Advantage**: ~25% more profit using Trading Posts
- All planetary outposts share inventory/pricing
- Space Stations have separate, inferior pricing

### 3.4 Price Modifier Effects by Tier

Higher-tier items are **less affected** by system modifiers:
- Tier 5: 100% modifier effect
- Tier 4: 80% modifier effect  
- Tier 3: 60% modifier effect
- Tier 2: 40% modifier effect
- Tier 1: 20% modifier effect

## 4. Coordinate System Format

### 4.1 Signal Booster Format

**Structure**: `HUKYA:046A:0081:0D6D:0038`
- First section: Unknown/unused
- Middle 3 sections: Regional coordinates (046A:0081:0D6D)
- Last section: Solar System Index (0038)

### 4.2 Portal Address System

**12-digit glyph sequence** with different coordinate origin:
- Uses galactic center as 0,0,0
- X-axis: 001-FFF (East-West, 800 is border)
- Y-axis: 01-FF (Up-Down, 80 is border)
- Z-axis: Width dimension

### 4.3 Galaxy Structure

- **Dimensions**: 819,000 LY radius, 51,000 LY height
- **Region Size**: ~400 LY³ each
- **Systems per Region**: Up to 4,096 (typically <600 visible)
- **Navigation**: Cardinal directions with compass rose

## 5. Save File Structure

### 5.1 File Format

- **Encryption**: Native save files are encrypted
- **Decrypted Format**: JSON structure after processing
- **Compression**: Newer saves use compressed format

### 5.2 Key Data Sections

**Available in Save Files**:
- Player inventory and units
- Discovered systems with coordinates
- Known products with last seen prices
- Trading history
- Discovery log (systems, planets, species)
- System economy data (type, strength)

### 5.3 Extraction Limitations

- **Encryption**: Requires community tools for decryption
- **Structure Changes**: Format may change with game updates
- **Access Restrictions**: Platform-dependent file locations

## 6. Community Tools & APIs

### 6.1 Save File Tools

**Active Community Tools**:
- **nmssavetool**: Decrypt/encrypt saves to JSON
- **NomNom**: Comprehensive save editor with item lookup
- **NMS Save Editor**: GitHub-based editor
- **NMS Save Parser**: JSON GUI parser

### 6.2 Trading & Navigation Tools

**Available Resources**:
- **Assistant for No Man's Sky**: Mobile/desktop app with API
- **Portal Decoder**: Coordinate conversion tools
- **Galactic Atlas**: Community mapping project
- **NMS Resources**: Trading charts and guides
- **Portal Repository**: Community coordinate database

### 6.3 API Availability

**Limited Official APIs**:
- Assistant for No Man's Sky provides some API access
- Most data sourced from community wikis
- No official game API for real-time market data

## 7. Technical Implementation Considerations

### 7.1 Data Requirements

**Core Data Models**:
```
Items: ID, name, base_value, category, rarity_tier, stack_size
Systems: ID, name, coordinates, economy_type, economy_strength, galaxy
Prices: ID, item_id, system_id, buy_price, sell_price, timestamp, station_type, modifiers
```

### 7.2 Price Calculation Logic

```
Actual_Price = Base_Value × (1 + (System_Modifier × Tier_Effect))
Trading_Post_Price = Space_Station_Price × Trading_Post_Multiplier
```

### 7.3 Coordinate Conversion

**Required Functions**:
- Signal Booster → Portal Address conversion
- Galactic coordinates → XYZ positioning
- Distance calculations between systems
- Portal glyph encoding/decoding

## 8. Market Analysis Opportunities

### 8.1 Profit Optimization

**Key Factors for Route Planning**:
- Economy type compatibility
- System modifier ranges
- Distance calculations
- Item tier selection
- Trading post vs station choice

### 8.2 Data Sources

**Primary Data Collection Methods**:
1. **Manual Entry**: User-submitted price data
2. **Save File Parsing**: Extract discovered systems and known prices
3. **Community APIs**: Limited integration with existing tools
4. **Crowd-sourcing**: Community-driven data collection

## 9. Recommendations for Implementation

### 9.1 Architecture Priorities

1. **Flexible Data Model**: Support all economy types and tiers
2. **Coordinate Handling**: Multi-format coordinate support
3. **Price History**: Track temporal price changes
4. **Route Optimization**: Implement efficient pathfinding algorithms

### 9.2 Integration Strategy

1. **Save File Integration**: Implement parser for discovery data
2. **Community Tool APIs**: Integrate where available
3. **Manual Data Entry**: Primary data source initially
4. **Export Compatibility**: Support standard coordinate formats

### 9.3 User Experience Focus

1. **Simplified Input**: Easy price entry with validation
2. **Visual Route Planning**: Clear profit visualization
3. **Mobile Support**: Touch-friendly trading interface
4. **Offline Capability**: Core features work without connectivity

## Conclusion

No Man's Sky's economy system is complex but well-documented by the community. The 7 economy types, 5-tier rarity system, and modifier-based pricing create substantial trading opportunities. While official APIs are limited, active community tools and extensive documentation provide solid foundations for building a comprehensive market assistant.

**Key Success Factors**:
- Accurate price modifier calculations
- Efficient route optimization algorithms
- User-friendly coordinate handling
- Integration with community tools where possible
- Robust manual data entry systems

The research indicates strong feasibility for developing a comprehensive market assistant that can provide real value to No Man's Sky traders through optimized route planning and market analysis.

---

**Research Completed**: January 2024  
**Task Status**: ✅ Complete  
**Next Phase**: Technology Stack Selection (Task 1.2)