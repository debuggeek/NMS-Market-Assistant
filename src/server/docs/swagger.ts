import swaggerJSDoc from 'swagger-jsdoc';

const swaggerOptions: swaggerJSDoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'No Man\'s Sky Market Assistant API',
      version: '1.0.0',
      description: 'A comprehensive API for tracking and analyzing system market prices for optimal trading strategies in No Man\'s Sky',
      contact: {
        name: 'NMS Market Assistant Team',
        email: 'support@nmsmarketassistant.com'
      },
      license: {
        name: 'MIT',
        url: 'https://opensource.org/licenses/MIT'
      }
    },
    servers: [
      {
        url: 'http://localhost:3001/api/v1',
        description: 'Development server'
      }
    ],
    components: {
      schemas: {
        Item: {
          type: 'object',
          properties: {
            id: {
              type: 'integer',
              description: 'Unique item identifier'
            },
            name: {
              type: 'string',
              description: 'Item name',
              example: 'Activated Copper'
            },
            baseValue: {
              type: 'integer',
              description: 'Base value in units',
              example: 245
            },
            category: {
              type: 'string',
              description: 'Item category',
              example: 'Stellar Metal'
            },
            rarityTier: {
              type: 'integer',
              minimum: 1,
              maximum: 5,
              description: 'Rarity tier (1-5)',
              example: 3
            },
            stackSize: {
              type: 'integer',
              description: 'Maximum stack size',
              example: 250
            },
            description: {
              type: 'string',
              description: 'Item description',
              nullable: true
            },
            gameId: {
              type: 'string',
              description: 'In-game identifier',
              nullable: true
            },
            isActive: {
              type: 'boolean',
              description: 'Whether item is active',
              default: true
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: 'Creation timestamp'
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
              description: 'Last update timestamp'
            }
          }
        },
        System: {
          type: 'object',
          properties: {
            id: {
              type: 'integer',
              description: 'Unique system identifier'
            },
            name: {
              type: 'string',
              description: 'System name',
              example: 'Drogradur'
            },
            signalBoosterCoords: {
              type: 'string',
              pattern: '^[A-Z0-9]{5}:[A-F0-9]{4}:[A-F0-9]{4}:[A-F0-9]{4}:[A-F0-9]{4}$',
              description: 'Signal booster coordinates',
              example: 'HUKYA:0126:007F:0D6D:00A3',
              nullable: true
            },
            portalAddress: {
              type: 'string',
              pattern: '^[A-F0-9]{12}$',
              description: 'Portal address (12 hex characters)',
              example: '126007F0D6D00A3',
              nullable: true
            },
            galacticCoordX: {
              type: 'integer',
              description: 'Galactic X coordinate',
              nullable: true
            },
            galacticCoordY: {
              type: 'integer',
              description: 'Galactic Y coordinate',
              nullable: true
            },
            galacticCoordZ: {
              type: 'integer',
              description: 'Galactic Z coordinate',
              nullable: true
            },
            economyType: {
              type: 'string',
              enum: ['Trading', 'Manufacturing', 'Mining', 'Scientific', 'Advanced Materials', 'Technology', 'Power Generation'],
              description: 'Economy type'
            },
            economyStrength: {
              type: 'integer',
              enum: [1, 2, 3],
              description: 'Economy strength (1=Poor, 2=Adequate, 3=Wealthy)'
            },
            economyBuyModifier: {
              type: 'number',
              minimum: -1,
              maximum: 1,
              description: 'Buy price modifier',
              nullable: true
            },
            economySellModifier: {
              type: 'number',
              minimum: -1,
              maximum: 1,
              description: 'Sell price modifier',
              nullable: true
            },
            conflictLevel: {
              type: 'integer',
              minimum: 0,
              maximum: 3,
              description: 'Conflict level (0=Peaceful, 3=High Conflict)',
              nullable: true
            },
            galaxy: {
              type: 'string',
              description: 'Galaxy name',
              default: 'Euclid'
            },
            region: {
              type: 'string',
              description: 'Region name',
              nullable: true
            },
            discoveredBy: {
              type: 'string',
              description: 'Player who discovered the system',
              nullable: true
            },
            isOutlawSystem: {
              type: 'boolean',
              description: 'Whether this is an outlaw system',
              default: false
            },
            hasSpaceStation: {
              type: 'boolean',
              description: 'Whether system has a space station',
              default: true
            },
            hasTradingPosts: {
              type: 'boolean',
              description: 'Whether system has trading posts',
              default: true
            },
            notes: {
              type: 'string',
              description: 'Additional notes',
              nullable: true
            },
            isActive: {
              type: 'boolean',
              description: 'Whether system is active',
              default: true
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: 'Creation timestamp'
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
              description: 'Last update timestamp'
            }
          }
        },
        Price: {
          type: 'object',
          properties: {
            id: {
              type: 'integer',
              description: 'Unique price identifier'
            },
            itemId: {
              type: 'integer',
              description: 'Item identifier'
            },
            systemId: {
              type: 'integer',
              description: 'System identifier'
            },
            buyPrice: {
              type: 'integer',
              minimum: 0,
              description: 'Buy price in units',
              nullable: true
            },
            sellPrice: {
              type: 'integer',
              minimum: 0,
              description: 'Sell price in units',
              nullable: true
            },
            stationType: {
              type: 'string',
              enum: ['space_station', 'trading_post', 'outpost', 'freighter'],
              description: 'Type of trading station'
            },
            profitPerUnit: {
              type: 'integer',
              description: 'Profit per unit (calculated)',
              nullable: true
            },
            profitMargin: {
              type: 'number',
              description: 'Profit margin percentage (calculated)',
              nullable: true
            },
            priceModifierUsed: {
              type: 'number',
              minimum: -1,
              maximum: 1,
              description: 'Price modifier applied',
              nullable: true
            },
            tierEffectApplied: {
              type: 'number',
              minimum: -1,
              maximum: 1,
              description: 'Tier effect applied',
              nullable: true
            },
            supplyLevel: {
              type: 'string',
              enum: ['very_low', 'low', 'medium', 'high', 'very_high'],
              description: 'Supply level',
              nullable: true
            },
            demandLevel: {
              type: 'string',
              enum: ['very_low', 'low', 'medium', 'high', 'very_high'],
              description: 'Demand level',
              nullable: true
            },
            quantityAvailable: {
              type: 'integer',
              minimum: 0,
              description: 'Quantity available for purchase',
              nullable: true
            },
            dataSource: {
              type: 'string',
              enum: ['manual', 'save_file', 'community', 'estimated'],
              description: 'Source of price data',
              default: 'manual'
            },
            reliability: {
              type: 'number',
              minimum: 0,
              maximum: 1,
              description: 'Data reliability score',
              default: 0.8
            },
            reportedBy: {
              type: 'string',
              description: 'User who reported the price',
              nullable: true
            },
            observedAt: {
              type: 'string',
              format: 'date-time',
              description: 'When price was observed'
            },
            expiresAt: {
              type: 'string',
              format: 'date-time',
              description: 'When price data expires',
              nullable: true
            },
            notes: {
              type: 'string',
              description: 'Additional notes',
              nullable: true
            },
            isActive: {
              type: 'boolean',
              description: 'Whether price is active',
              default: true
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: 'Creation timestamp'
            },
            updatedAt: {
              type: 'string',
              format: 'date-time',
              description: 'Last update timestamp'
            }
          }
        },
        PriceAlert: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              description: 'Unique alert identifier'
            },
            itemId: {
              type: 'integer',
              description: 'Item to monitor'
            },
            systemId: {
              type: 'integer',
              description: 'System to monitor (optional)',
              nullable: true
            },
            alertType: {
              type: 'string',
              enum: ['price_drop', 'price_rise', 'profit_opportunity', 'volatility_high', 'best_buy', 'best_sell'],
              description: 'Type of alert'
            },
            targetPrice: {
              type: 'number',
              description: 'Target price threshold',
              nullable: true
            },
            minProfitMargin: {
              type: 'number',
              description: 'Minimum profit margin percentage',
              nullable: true
            },
            maxDistance: {
              type: 'number',
              description: 'Maximum distance for trade routes',
              nullable: true
            },
            userId: {
              type: 'string',
              description: 'User identifier',
              nullable: true
            },
            isActive: {
              type: 'boolean',
              description: 'Whether alert is active',
              default: true
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: 'Creation timestamp'
            },
            lastTriggered: {
              type: 'string',
              format: 'date-time',
              description: 'Last trigger timestamp',
              nullable: true
            },
            metadata: {
              type: 'object',
              description: 'Additional alert metadata'
            }
          }
        },
        ApiResponse: {
          type: 'object',
          properties: {
            data: {
              description: 'Response data'
            },
            message: {
              type: 'string',
              description: 'Response message',
              nullable: true
            },
            timestamp: {
              type: 'string',
              format: 'date-time',
              description: 'Response timestamp'
            }
          }
        },
        PaginatedResponse: {
          type: 'object',
          properties: {
            data: {
              type: 'array',
              description: 'Response data array'
            },
            pagination: {
              type: 'object',
              properties: {
                page: {
                  type: 'integer',
                  description: 'Current page'
                },
                limit: {
                  type: 'integer',
                  description: 'Items per page'
                },
                total: {
                  type: 'integer',
                  description: 'Total items'
                },
                totalPages: {
                  type: 'integer',
                  description: 'Total pages'
                },
                hasNext: {
                  type: 'boolean',
                  description: 'Has next page'
                },
                hasPrev: {
                  type: 'boolean',
                  description: 'Has previous page'
                }
              }
            },
            timestamp: {
              type: 'string',
              format: 'date-time',
              description: 'Response timestamp'
            }
          }
        },
        Error: {
          type: 'object',
          properties: {
            error: {
              type: 'string',
              description: 'Error message'
            },
            code: {
              type: 'string',
              description: 'Error code'
            },
            timestamp: {
              type: 'string',
              format: 'date-time',
              description: 'Error timestamp'
            }
          }
        }
      },
      parameters: {
        PageParam: {
          name: 'page',
          in: 'query',
          description: 'Page number',
          schema: {
            type: 'integer',
            minimum: 1,
            default: 1
          }
        },
        LimitParam: {
          name: 'limit',
          in: 'query',
          description: 'Number of items per page',
          schema: {
            type: 'integer',
            minimum: 1,
            maximum: 100,
            default: 20
          }
        },
        SortByParam: {
          name: 'sortBy',
          in: 'query',
          description: 'Field to sort by',
          schema: {
            type: 'string'
          }
        },
        SortOrderParam: {
          name: 'sortOrder',
          in: 'query',
          description: 'Sort order',
          schema: {
            type: 'string',
            enum: ['asc', 'desc'],
            default: 'asc'
          }
        }
      },
      responses: {
        BadRequest: {
          description: 'Bad Request',
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/Error'
              }
            }
          }
        },
        NotFound: {
          description: 'Resource not found',
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/Error'
              }
            }
          }
        },
        InternalServerError: {
          description: 'Internal Server Error',
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/Error'
              }
            }
          }
        }
      }
    },
    tags: [
      {
        name: 'Items',
        description: 'Item management endpoints'
      },
      {
        name: 'Systems',
        description: 'System management endpoints'
      },
      {
        name: 'Prices',
        description: 'Price tracking endpoints'
      },
      {
        name: 'Analysis',
        description: 'Price analysis and market intelligence'
      },
      {
        name: 'Alerts',
        description: 'Price alert management'
      },
      {
        name: 'API',
        description: 'API information'
      }
    ],
    paths: {
      '/': {
        get: {
          tags: ['API'],
          summary: 'Get API information',
          description: 'Returns basic API information and available endpoints',
          responses: {
            '200': {
              description: 'API information',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      message: { type: 'string' },
                      version: { type: 'string' },
                      endpoints: { type: 'object' },
                      docs: { type: 'string' },
                      timestamp: { type: 'string', format: 'date-time' }
                    }
                  }
                }
              }
            }
          }
        }
      },
      '/items': {
        get: {
          tags: ['Items'],
          summary: 'Get all items',
          description: 'Retrieve items with optional filtering and pagination',
          parameters: [
            { $ref: '#/components/parameters/PageParam' },
            { $ref: '#/components/parameters/LimitParam' },
            { $ref: '#/components/parameters/SortByParam' },
            { $ref: '#/components/parameters/SortOrderParam' },
            {
              name: 'name',
              in: 'query',
              description: 'Filter by item name',
              schema: { type: 'string' }
            },
            {
              name: 'category',
              in: 'query',
              description: 'Filter by category',
              schema: { type: 'string' }
            },
            {
              name: 'rarityTier',
              in: 'query',
              description: 'Filter by rarity tier',
              schema: { type: 'integer', minimum: 1, maximum: 5 }
            },
            {
              name: 'minBaseValue',
              in: 'query',
              description: 'Minimum base value',
              schema: { type: 'integer', minimum: 0 }
            },
            {
              name: 'maxBaseValue',
              in: 'query',
              description: 'Maximum base value',
              schema: { type: 'integer', minimum: 0 }
            },
            {
              name: 'isActive',
              in: 'query',
              description: 'Filter by active status',
              schema: { type: 'boolean' }
            }
          ],
          responses: {
            '200': {
              description: 'List of items',
              content: {
                'application/json': {
                  schema: {
                    allOf: [
                      { $ref: '#/components/schemas/PaginatedResponse' },
                      {
                        type: 'object',
                        properties: {
                          data: {
                            type: 'array',
                            items: { $ref: '#/components/schemas/Item' }
                          }
                        }
                      }
                    ]
                  }
                }
              }
            },
            '400': { $ref: '#/components/responses/BadRequest' },
            '500': { $ref: '#/components/responses/InternalServerError' }
          }
        },
        post: {
          tags: ['Items'],
          summary: 'Create a new item',
          description: 'Create a new tradeable item',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['name', 'baseValue', 'category', 'rarityTier', 'stackSize'],
                  properties: {
                    name: { type: 'string', minLength: 1, maxLength: 255 },
                    baseValue: { type: 'integer', minimum: 0 },
                    category: { type: 'string', minLength: 1, maxLength: 100 },
                    rarityTier: { type: 'integer', minimum: 1, maximum: 5 },
                    stackSize: { type: 'integer', minimum: 1, maximum: 10000 },
                    description: { type: 'string', maxLength: 1000, nullable: true },
                    gameId: { type: 'string', maxLength: 100, nullable: true },
                    isActive: { type: 'boolean', default: true }
                  }
                }
              }
            }
          },
          responses: {
            '201': {
              description: 'Item created successfully',
              content: {
                'application/json': {
                  schema: {
                    allOf: [
                      { $ref: '#/components/schemas/ApiResponse' },
                      {
                        type: 'object',
                        properties: {
                          data: { $ref: '#/components/schemas/Item' }
                        }
                      }
                    ]
                  }
                }
              }
            },
            '400': { $ref: '#/components/responses/BadRequest' },
            '500': { $ref: '#/components/responses/InternalServerError' }
          }
        }
      },
      '/items/{id}': {
        get: {
          tags: ['Items'],
          summary: 'Get item by ID',
          description: 'Retrieve a specific item by its ID',
          parameters: [
            {
              name: 'id',
              in: 'path',
              required: true,
              description: 'Item ID',
              schema: { type: 'integer' }
            }
          ],
          responses: {
            '200': {
              description: 'Item details',
              content: {
                'application/json': {
                  schema: {
                    allOf: [
                      { $ref: '#/components/schemas/ApiResponse' },
                      {
                        type: 'object',
                        properties: {
                          data: { $ref: '#/components/schemas/Item' }
                        }
                      }
                    ]
                  }
                }
              }
            },
            '404': { $ref: '#/components/responses/NotFound' },
            '500': { $ref: '#/components/responses/InternalServerError' }
          }
        },
        put: {
          tags: ['Items'],
          summary: 'Update item',
          description: 'Update an existing item',
          parameters: [
            {
              name: 'id',
              in: 'path',
              required: true,
              description: 'Item ID',
              schema: { type: 'integer' }
            }
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    name: { type: 'string', minLength: 1, maxLength: 255 },
                    baseValue: { type: 'integer', minimum: 0 },
                    category: { type: 'string', minLength: 1, maxLength: 100 },
                    rarityTier: { type: 'integer', minimum: 1, maximum: 5 },
                    stackSize: { type: 'integer', minimum: 1, maximum: 10000 },
                    description: { type: 'string', maxLength: 1000, nullable: true },
                    gameId: { type: 'string', maxLength: 100, nullable: true },
                    isActive: { type: 'boolean' }
                  }
                }
              }
            }
          },
          responses: {
            '200': {
              description: 'Item updated successfully',
              content: {
                'application/json': {
                  schema: {
                    allOf: [
                      { $ref: '#/components/schemas/ApiResponse' },
                      {
                        type: 'object',
                        properties: {
                          data: { $ref: '#/components/schemas/Item' }
                        }
                      }
                    ]
                  }
                }
              }
            },
            '400': { $ref: '#/components/responses/BadRequest' },
            '404': { $ref: '#/components/responses/NotFound' },
            '500': { $ref: '#/components/responses/InternalServerError' }
          }
        },
        delete: {
          tags: ['Items'],
          summary: 'Delete item',
          description: 'Delete an existing item',
          parameters: [
            {
              name: 'id',
              in: 'path',
              required: true,
              description: 'Item ID',
              schema: { type: 'integer' }
            }
          ],
          responses: {
            '200': {
              description: 'Item deleted successfully',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      message: { type: 'string' },
                      deletedId: { type: 'integer' },
                      timestamp: { type: 'string', format: 'date-time' }
                    }
                  }
                }
              }
            },
            '404': { $ref: '#/components/responses/NotFound' },
            '500': { $ref: '#/components/responses/InternalServerError' }
          }
        }
      },
      '/items/stats': {
        get: {
          tags: ['Items'],
          summary: 'Get item statistics',
          description: 'Get category statistics and rarity distribution',
          responses: {
            '200': {
              description: 'Item statistics',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      categoryStats: { type: 'array' },
                      rarityDistribution: { type: 'array' },
                      timestamp: { type: 'string', format: 'date-time' }
                    }
                  }
                }
              }
            },
            '500': { $ref: '#/components/responses/InternalServerError' }
          }
        }
      },
      '/systems': {
        get: {
          tags: ['Systems'],
          summary: 'Get all systems',
          description: 'Retrieve systems with optional filtering and pagination',
          parameters: [
            { $ref: '#/components/parameters/PageParam' },
            { $ref: '#/components/parameters/LimitParam' },
            { $ref: '#/components/parameters/SortByParam' },
            { $ref: '#/components/parameters/SortOrderParam' },
            {
              name: 'name',
              in: 'query',
              description: 'Filter by system name',
              schema: { type: 'string' }
            },
            {
              name: 'economyType',
              in: 'query',
              description: 'Filter by economy type',
              schema: {
                type: 'string',
                enum: ['Trading', 'Manufacturing', 'Mining', 'Scientific', 'Advanced Materials', 'Technology', 'Power Generation']
              }
            },
            {
              name: 'galaxy',
              in: 'query',
              description: 'Filter by galaxy',
              schema: { type: 'string' }
            }
          ],
          responses: {
            '200': {
              description: 'List of systems',
              content: {
                'application/json': {
                  schema: {
                    allOf: [
                      { $ref: '#/components/schemas/PaginatedResponse' },
                      {
                        type: 'object',
                        properties: {
                          data: {
                            type: 'array',
                            items: { $ref: '#/components/schemas/System' }
                          }
                        }
                      }
                    ]
                  }
                }
              }
            },
            '400': { $ref: '#/components/responses/BadRequest' },
            '500': { $ref: '#/components/responses/InternalServerError' }
          }
        },
        post: {
          tags: ['Systems'],
          summary: 'Create a new system',
          description: 'Create a new star system',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['name', 'economyType', 'economyStrength'],
                  properties: {
                    name: { type: 'string', minLength: 1, maxLength: 255 },
                    signalBoosterCoords: {
                      type: 'string',
                      pattern: '^[A-Z0-9]{5}:[A-F0-9]{4}:[A-F0-9]{4}:[A-F0-9]{4}:[A-F0-9]{4}$',
                      nullable: true
                    },
                    portalAddress: {
                      type: 'string',
                      pattern: '^[A-F0-9]{12}$',
                      nullable: true
                    },
                    economyType: {
                      type: 'string',
                      enum: ['Trading', 'Manufacturing', 'Mining', 'Scientific', 'Advanced Materials', 'Technology', 'Power Generation']
                    },
                    economyStrength: {
                      type: 'integer',
                      enum: [1, 2, 3]
                    },
                    galaxy: { type: 'string', default: 'Euclid' },
                    conflictLevel: { type: 'integer', minimum: 0, maximum: 3 },
                    isOutlawSystem: { type: 'boolean', default: false },
                    hasSpaceStation: { type: 'boolean', default: true },
                    hasTradingPosts: { type: 'boolean', default: true }
                  }
                }
              }
            }
          },
          responses: {
            '201': {
              description: 'System created successfully',
              content: {
                'application/json': {
                  schema: {
                    allOf: [
                      { $ref: '#/components/schemas/ApiResponse' },
                      {
                        type: 'object',
                        properties: {
                          data: { $ref: '#/components/schemas/System' }
                        }
                      }
                    ]
                  }
                }
              }
            },
            '400': { $ref: '#/components/responses/BadRequest' },
            '500': { $ref: '#/components/responses/InternalServerError' }
          }
        }
      },
      '/prices': {
        get: {
          tags: ['Prices'],
          summary: 'Get all prices',
          description: 'Retrieve prices with optional filtering and pagination',
          parameters: [
            { $ref: '#/components/parameters/PageParam' },
            { $ref: '#/components/parameters/LimitParam' },
            { $ref: '#/components/parameters/SortByParam' },
            { $ref: '#/components/parameters/SortOrderParam' },
            {
              name: 'itemId',
              in: 'query',
              description: 'Filter by item ID',
              schema: { type: 'integer' }
            },
            {
              name: 'systemId',
              in: 'query',
              description: 'Filter by system ID',
              schema: { type: 'integer' }
            },
            {
              name: 'stationType',
              in: 'query',
              description: 'Filter by station type',
              schema: {
                type: 'string',
                enum: ['space_station', 'trading_post', 'outpost', 'freighter']
              }
            }
          ],
          responses: {
            '200': {
              description: 'List of prices',
              content: {
                'application/json': {
                  schema: {
                    allOf: [
                      { $ref: '#/components/schemas/PaginatedResponse' },
                      {
                        type: 'object',
                        properties: {
                          data: {
                            type: 'array',
                            items: { $ref: '#/components/schemas/Price' }
                          }
                        }
                      }
                    ]
                  }
                }
              }
            },
            '400': { $ref: '#/components/responses/BadRequest' },
            '500': { $ref: '#/components/responses/InternalServerError' }
          }
        },
        post: {
          tags: ['Prices'],
          summary: 'Create a new price',
          description: 'Create a new price entry',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['itemId', 'systemId', 'stationType'],
                  properties: {
                    itemId: { type: 'integer', minimum: 1 },
                    systemId: { type: 'integer', minimum: 1 },
                    buyPrice: { type: 'integer', minimum: 0, nullable: true },
                    sellPrice: { type: 'integer', minimum: 0, nullable: true },
                    stationType: {
                      type: 'string',
                      enum: ['space_station', 'trading_post', 'outpost', 'freighter']
                    },
                    dataSource: {
                      type: 'string',
                      enum: ['manual', 'save_file', 'community', 'estimated'],
                      default: 'manual'
                    },
                    reliability: { type: 'number', minimum: 0, maximum: 1, default: 0.8 }
                  }
                }
              }
            }
          },
          responses: {
            '201': {
              description: 'Price created successfully',
              content: {
                'application/json': {
                  schema: {
                    allOf: [
                      { $ref: '#/components/schemas/ApiResponse' },
                      {
                        type: 'object',
                        properties: {
                          data: { $ref: '#/components/schemas/Price' }
                        }
                      }
                    ]
                  }
                }
              }
            },
            '400': { $ref: '#/components/responses/BadRequest' },
            '404': { $ref: '#/components/responses/NotFound' },
            '500': { $ref: '#/components/responses/InternalServerError' }
          }
        }
      },
      '/analysis/profit-margins': {
        get: {
          tags: ['Analysis'],
          summary: 'Calculate profit margins',
          description: 'Calculate profit margins for trade opportunities',
          parameters: [
            {
              name: 'itemId',
              in: 'query',
              description: 'Filter by item ID',
              schema: { type: 'integer' }
            },
            {
              name: 'minProfitMargin',
              in: 'query',
              description: 'Minimum profit margin percentage',
              schema: { type: 'number', default: 10 }
            },
            {
              name: 'limit',
              in: 'query',
              description: 'Maximum results',
              schema: { type: 'integer', default: 50 }
            }
          ],
          responses: {
            '200': {
              description: 'Profit margin analysis',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      data: { type: 'array' },
                      count: { type: 'integer' },
                      filters: { type: 'object' },
                      summary: { type: 'object' },
                      timestamp: { type: 'string', format: 'date-time' }
                    }
                  }
                }
              }
            },
            '400': { $ref: '#/components/responses/BadRequest' },
            '500': { $ref: '#/components/responses/InternalServerError' }
          }
        }
      },
      '/alerts': {
        get: {
          tags: ['Alerts'],
          summary: 'Get all alerts',
          description: 'Retrieve price alerts with optional filtering',
          parameters: [
            {
              name: 'userId',
              in: 'query',
              description: 'Filter by user ID',
              schema: { type: 'string' }
            },
            {
              name: 'alertType',
              in: 'query',
              description: 'Filter by alert type',
              schema: {
                type: 'string',
                enum: ['price_drop', 'price_rise', 'profit_opportunity', 'volatility_high', 'best_buy', 'best_sell']
              }
            },
            {
              name: 'isActive',
              in: 'query',
              description: 'Filter by active status',
              schema: { type: 'boolean' }
            }
          ],
          responses: {
            '200': {
              description: 'List of alerts',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      data: {
                        type: 'array',
                        items: { $ref: '#/components/schemas/PriceAlert' }
                      },
                      count: { type: 'integer' },
                      stats: { type: 'object' },
                      timestamp: { type: 'string', format: 'date-time' }
                    }
                  }
                }
              }
            },
            '500': { $ref: '#/components/responses/InternalServerError' }
          }
        },
        post: {
          tags: ['Alerts'],
          summary: 'Create a new alert',
          description: 'Create a new price alert',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['itemId', 'alertType'],
                  properties: {
                    itemId: { type: 'integer', minimum: 1 },
                    systemId: { type: 'integer', minimum: 1, nullable: true },
                    alertType: {
                      type: 'string',
                      enum: ['price_drop', 'price_rise', 'profit_opportunity', 'volatility_high', 'best_buy', 'best_sell']
                    },
                    targetPrice: { type: 'number', minimum: 0, nullable: true },
                    minProfitMargin: { type: 'number', minimum: 0, maximum: 1000, nullable: true },
                    maxDistance: { type: 'number', minimum: 0, nullable: true },
                    userId: { type: 'string', nullable: true }
                  }
                }
              }
            }
          },
          responses: {
            '201': {
              description: 'Alert created successfully',
              content: {
                'application/json': {
                  schema: {
                    allOf: [
                      { $ref: '#/components/schemas/ApiResponse' },
                      {
                        type: 'object',
                        properties: {
                          data: { $ref: '#/components/schemas/PriceAlert' }
                        }
                      }
                    ]
                  }
                }
              }
            },
            '400': { $ref: '#/components/responses/BadRequest' },
            '404': { $ref: '#/components/responses/NotFound' },
            '500': { $ref: '#/components/responses/InternalServerError' }
          }
        }
      }
    }
  },
  apis: [] // No additional file paths needed since we're defining everything here
};

export const swaggerSpec = swaggerJSDoc(swaggerOptions);