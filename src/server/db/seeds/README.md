# Database Seeding System

This directory contains the database seeding system for the No Man's Sky Market Assistant. The seeding system populates the database with realistic market data based on actual No Man's Sky game mechanics and community research.

## Overview

The seeding system consists of:
- **Item data**: 30+ common NMS items across all major categories
- **System data**: 17 systems representing all economy types and strengths
- **Price generation**: Realistic pricing based on economy mechanics
- **Validation system**: Data quality and consistency checks

## Data Sources and Assumptions

### Research Sources
- **No Man's Sky Wiki**: Official item data, base values, and descriptions
- **NMS Coordinate Exchange**: Real system coordinates and economy data
- **Community Trading Guides**: Market analysis and pricing patterns
- **In-game Observations**: Economy mechanics and trade route analysis

### Key Assumptions

#### Economy Mechanics
1. **Economy Types**: 7 primary types (Trading, Manufacturing, Mining, Scientific, Advanced Materials, Technology, Power Generation)
2. **Economy Strength**: 3 levels (1=Weak, 2=Average, 3=Strong) affecting price modifiers
3. **Price Modifiers**: 
   - Buy prices: -50% to 0% of base value
   - Sell prices: 0% to +80% of base value
4. **Station Types**: Different trading locations have slight price variations

#### Item Categories
- **Trade Commodities**: High-value manufactured goods (best profit margins)
- **Raw Materials**: Basic resources with lower values but high availability
- **Manufactured Products**: Mid-tier crafted items
- **Organic Products**: Agricultural and biological materials
- **Gas Products**: Atmospheric harvesting materials
- **Anomalous Materials**: Special/rare items with unique properties
- **Technology Components**: Advanced crafting materials

#### Market Dynamics
- **Supply/Demand**: Economy type determines item availability and demand
- **Price Variation**: ±10% random variation for realism
- **Data Aging**: Prices become less reliable over time (2% per hour)
- **Station Differences**: Trading posts offer slightly better prices than space stations

## File Structure

```
seeds/
├── README.md              # This documentation
├── seed.ts               # Main seeding script
├── validate.ts           # Data validation script
└── data/
    ├── items.ts          # Item seed data
    ├── systems.ts        # System seed data
    └── prices.ts         # Price generation logic
```

## Usage

### Running the Seeding Script

```bash
# Full database seed (items, systems, and prices)
npm run seed

# Clear existing data and reseed
npm run seed -- --clear

# Seed only specific data types
npm run seed -- --items-only
npm run seed -- --systems-only
npm run seed -- --prices-only

# Limit price generation
npm run seed -- --max-prices 3

# Quiet mode
npm run seed -- --quiet
```

### Validating Seed Data

```bash
# Validate all seed data
npm run validate-seeds
```

The validation script checks:
- Required field presence
- Data type validation
- Uniqueness constraints
- Value range validation
- Format validation (coordinates, addresses)
- Distribution analysis
- Data quality metrics

## Seed Data Details

### Items (30+ items)

#### By Category
- **Trade Commodities**: 6 items (Activated metals, Fusion Ignitor, Stasis Device)
- **Raw Materials**: 8 items (Ferrite variants, Chromatic metals)
- **Manufactured Products**: 4 items (Glass variants, Circuit Board, Quantum Processor)
- **Organic Products**: 4 items (Mordite, Faecium, Living Pearl, etc.)
- **Gas Products**: 4 items (Oxygen, Sulphurine, Radon, Nitrogen)
- **Anomalous Materials**: 3 items (Nanites, Runaway Mould, Activated Stella)
- **Technology Components**: 3 items (Wiring Loom, Ion Battery, Superconductor)

#### By Rarity Tier
- **Tier 1** (Legendary): 4 items - highest value, lowest stack size
- **Tier 2** (Rare): 8 items - high value manufactured goods
- **Tier 3** (Uncommon): 7 items - mid-tier materials
- **Tier 4** (Common): 9 items - basic resources
- **Tier 5** (Very Common): 2 items - most basic materials

### Systems (17 systems)

#### By Economy Type
- **Trading**: 3 systems (including 1 outlaw system)
- **Manufacturing**: 2 systems
- **Mining**: 2 systems
- **Scientific**: 2 systems
- **Advanced Materials**: 1 system
- **Technology**: 2 systems
- **Power Generation**: 1 system

#### By Economy Strength
- **Strong (3)**: 8 systems - best price modifiers
- **Average (2)**: 7 systems - moderate modifiers
- **Weak (1)**: 2 systems - poor modifiers

#### By Galaxy
- **Euclid**: 16 systems (primary galaxy)
- **Hilbert Dimension**: 1 system (example from other galaxy)

### Price Generation

The price generation system creates realistic market data using:

1. **Base Price Calculation**: Item base value × economy modifiers × station modifiers
2. **Supply/Demand Logic**: Economy type determines item availability
3. **Realistic Timestamps**: Prices distributed over last 30 days
4. **Quality Metrics**: Reliability scoring based on data age and source
5. **Profit Calculations**: Margin and per-unit profit for trade route analysis

#### Price Formula
```
Final Price = Base Value × (1 + Economy Modifier + Station Modifier) × Tier Effect
```

Where:
- **Economy Modifier**: Based on economy type and strength (-0.50 to +0.80)
- **Station Modifier**: Small adjustment based on station type (±0.05)
- **Tier Effect**: Rarity tier multiplier (0.2 to 1.0)

## Data Quality Metrics

### Validation Checks
- **Format Validation**: Coordinate formats, portal addresses, required fields
- **Value Ranges**: Realistic price ranges for each rarity tier
- **Uniqueness**: No duplicate names, coordinates, or IDs
- **Relationships**: Valid economy type and item category combinations
- **Distribution**: Balanced representation across categories and types

### Expected Outcomes
After seeding, you should have:
- **Items**: 30+ validated items across all categories
- **Systems**: 17 systems covering all economy types
- **Prices**: 1000+ price entries with realistic market data
- **Coverage**: Every item available in multiple systems with varying prices

## Maintenance

### Adding New Items
1. Add item data to `data/items.ts`
2. Include proper category, rarity tier, and base value
3. Add game ID if known
4. Run validation to check data quality

### Adding New Systems
1. Add system data to `data/systems.ts`
2. Include valid coordinates and economy data
3. Set appropriate buy/sell modifiers
4. Run validation to verify format

### Updating Price Logic
1. Modify generation functions in `data/prices.ts`
2. Adjust economy preferences or modifiers
3. Test with limited dataset first
4. Run full seed to regenerate all prices

## Performance Considerations

- **Seeding Time**: Full seed takes 30-60 seconds for complete dataset
- **Memory Usage**: Minimal - processes data in batches
- **Database Size**: Approximately 50KB for full seed dataset
- **Index Usage**: All foreign keys and search columns are properly indexed

## Troubleshooting

### Common Issues

1. **Foreign Key Errors**: Ensure items and systems are seeded before prices
2. **Validation Failures**: Check data formats and required fields
3. **Duplicate Errors**: Run with `--clear` to reset existing data
4. **Performance Issues**: Use `--max-prices` to limit price generation

### Debug Mode
Enable verbose logging to see detailed seeding progress:
```bash
npm run seed -- --verbose
```

## Future Enhancements

1. **Real Save File Integration**: Parse actual NMS save files for discovered systems
2. **Community API Integration**: Pull live data from community sources
3. **Historical Price Tracking**: Track price changes over time
4. **Advanced Market Analysis**: Trend analysis and prediction
5. **User Contribution System**: Allow users to submit price updates

## Contributing

When adding new seed data:
1. Research actual NMS game mechanics and values
2. Follow existing naming conventions
3. Include proper categorization and metadata
4. Run validation before submitting
5. Document sources and assumptions