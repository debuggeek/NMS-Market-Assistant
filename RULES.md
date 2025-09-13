# Engineering Principles & Development Rules

This document establishes the core engineering principles and development rules for the No Man's Sky Market Assistant project.

## <× Architecture Principles

### 1. Layered Architecture
- **Database Layer**: Schema definitions, migrations, and raw data access
- **Repository Layer**: Data access abstraction with business-focused methods
- **Model Layer**: Business logic, validation, and domain entities
- **Service Layer**: Complex business operations and cross-model relationships  
- **API Layer**: HTTP endpoints, request/response handling
- **Client Layer**: UI components and state management

### 2. Separation of Concerns
- Each layer has a single, well-defined responsibility
- Models contain business logic, not data access code
- Repositories handle data persistence, not business rules
- Services orchestrate complex operations across multiple models
- DTOs handle serialization, not business logic

### 3. Dependency Direction
- Dependencies flow inward: API ’ Services ’ Models ’ Repositories ’ Database
- Inner layers never depend on outer layers
- Use dependency injection for loose coupling

## =Ê Data Management Rules

### 1. Database Design
- **Always use migrations** for schema changes
- **Foreign key constraints** must be defined for referential integrity
- **Indexes** required on frequently queried columns
- **Soft deletes** preferred over hard deletes (use `isActive` flag)
- **Timestamps** (`createdAt`, `updatedAt`) on all tables

### 2. Data Validation
- **Zod schemas** for all input validation
- **Validation at multiple layers**: DTO input, model creation, database constraints
- **Type safety** throughout the application stack
- **Sanitization** of user input to prevent injection attacks

### 3. Data Integrity
- **Atomic operations** using database transactions
- **Optimistic locking** with version fields where needed
- **Referential integrity** through foreign keys
- **Data consistency** checks in business logic

## =' Code Quality Standards

### 1. TypeScript Usage
```typescript
//  Good: Explicit types, readonly properties
export class Item {
  public readonly id?: number;
  public readonly name: string;
  
  constructor(data: ItemData) {
    // Validation first
    const validated = validateItem(data);
    this.name = validated.name;
  }
}

// L Bad: Any types, mutable properties
export class Item {
  public id: any;
  public name: any;
}
```

### 2. Error Handling
- **Never use generic `any` or `unknown` without proper type guards**
- **Structured error responses** with error codes and messages
- **Logging** at appropriate levels (error, warn, info, debug)
- **Graceful degradation** when external services fail

### 3. Naming Conventions
- **Classes**: PascalCase (`ItemRepository`, `PriceModel`)
- **Functions/Methods**: camelCase (`findById`, `calculateProfit`)
- **Constants**: SCREAMING_SNAKE_CASE (`MAX_CARGO_SIZE`)
- **Database**: snake_case (`item_id`, `created_at`)
- **DTOs**: Descriptive suffixes (`ItemResponseDto`, `CreatePriceRequest`)

## >ê Testing Requirements

### 1. Test Coverage
- **Minimum 80% code coverage** for core business logic
- **100% coverage** for critical paths (price calculations, trade routes)
- **Unit tests** for all models, repositories, and services
- **Integration tests** for API endpoints and database operations

### 2. Test Structure
```typescript
//  Good: Descriptive test names, clear arrange/act/assert
describe('ItemModel', () => {
  describe('calculateProfit', () => {
    it('should return correct profit margin for valid buy/sell prices', () => {
      // Arrange
      const item = new Item(validItemData);
      
      // Act
      const profit = item.calculateProfit(100, 150);
      
      // Assert
      expect(profit.margin).toBe(50);
    });
  });
});
```

### 3. Test Data
- **Fixtures** for consistent test data
- **Factory patterns** for creating test objects
- **Database isolation** for integration tests
- **Mock external dependencies** in unit tests

## = Security Guidelines

### 1. Input Validation
- **Validate all inputs** using Zod schemas
- **Sanitize user data** to prevent XSS and injection
- **Rate limiting** on API endpoints
- **SQL injection prevention** through parameterized queries

### 2. Data Protection
- **Never log sensitive data** (coordinates can be sensitive to some players)
- **Environment variables** for all configuration
- **Secure defaults** for all settings
- **Input size limits** to prevent DoS attacks

### 3. Authentication & Authorization (Future)
- **JWT tokens** for stateless authentication
- **Role-based access control** for admin features
- **API key authentication** for external integrations
- **Audit logging** for sensitive operations

## =€ Performance Standards

### 1. Database Performance
- **Query optimization**: Use EXPLAIN to analyze query plans
- **Connection pooling**: Limit concurrent database connections
- **Pagination**: Never return unbounded result sets
- **Caching**: Cache frequently accessed, rarely changed data

### 2. API Performance
- **Response time**: < 200ms for 95% of requests
- **Pagination**: Default 20 items, max 100 per page
- **Compression**: Gzip compression for responses > 1KB
- **ETags**: For cacheable responses

### 3. Memory Management
- **Limit result sets**: Use pagination and filtering
- **Clean up resources**: Close database connections, clear caches
- **Avoid memory leaks**: Proper event listener cleanup

## =Ý Documentation Requirements

### 1. Code Documentation
```typescript
/**
 * Calculate profit analysis between buy and sell prices
 * @param sellPrice - The selling price in units
 * @param cargoCapacity - Maximum cargo capacity
 * @returns Detailed profit analysis including margin and total profit
 */
calculateProfitWith(sellPrice: Price, cargoCapacity: number = 1000): ProfitAnalysis | null
```

### 2. API Documentation
- **OpenAPI/Swagger** specifications for all endpoints
- **Example requests/responses** for complex operations
- **Error code documentation** with troubleshooting guides
- **Rate limiting** and usage guidelines

### 3. Database Documentation
- **Schema documentation** with relationships diagram
- **Migration guides** for version upgrades
- **Data dictionary** with field descriptions
- **Backup and recovery** procedures

## = Development Workflow

### 1. Feature Development
1. **Create feature branch** from main
2. **Implement tests first** (TDD approach)
3. **Implement feature** following architectural patterns
4. **Update documentation** for new features
5. **Code review** before merging
6. **Integration testing** in staging environment

### 2. Database Changes
1. **Create migration** for schema changes
2. **Test migration** on copy of production data
3. **Backup strategy** before applying migrations
4. **Rollback plan** for failed migrations

### 3. Code Review Checklist
- [ ] Tests written and passing
- [ ] Documentation updated
- [ ] Error handling implemented
- [ ] Performance considerations addressed
- [ ] Security implications reviewed
- [ ] Breaking changes documented

## =á Error Handling Standards

### 1. Error Types
```typescript
//  Good: Structured error responses
export class ValidationError extends Error {
  constructor(
    public field: string,
    public code: string,
    message: string
  ) {
    super(message);
    this.name = 'ValidationError';
  }
}

// Use consistent error response format
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Item name is required",
    "details": ["name: String must contain at least 1 character(s)"],
    "timestamp": "2024-01-01T00:00:00.000Z"
  }
}
```

### 2. Error Logging
- **Log all errors** with context and stack traces
- **Structured logging** with consistent fields
- **Error alerting** for critical system failures
- **Performance monitoring** for error rates

## =È Monitoring & Observability

### 1. Application Metrics
- **Response times** by endpoint
- **Error rates** by error type
- **Database query performance**
- **Cache hit ratios**

### 2. Business Metrics
- **Trade opportunities** discovered per day
- **Price data** freshness and reliability
- **User engagement** with different features
- **Data quality** metrics

## =' Configuration Management

### 1. Environment Variables
```bash
# Database
DATABASE_URL=./data/nms-market.db
DATABASE_MAX_CONNECTIONS=10

# Application  
NODE_ENV=production
PORT=3000
LOG_LEVEL=info

# Features
ENABLE_CACHE=true
CACHE_TTL=3600
```

### 2. Configuration Validation
- **Validate all configuration** on startup
- **Fail fast** for missing required configuration
- **Default values** for optional settings
- **Environment-specific** configurations

---

## ¡ Quick Reference

### Common Patterns

**Repository Method Naming**:
- `find*` - Returns data or null
- `get*` - Returns data or throws error  
- `search*` - Returns filtered/paginated results
- `create*` - Creates new records
- `update*` - Modifies existing records
- `delete*` - Hard delete (rare)
- `*ByField` - Query by specific field

**Service Method Naming**:
- `analyze*` - Complex analysis operations
- `calculate*` - Mathematical computations
- `process*` - Multi-step operations
- `validate*` - Validation operations

**DTO Naming**:
- `*Request` - Input DTOs
- `*Response` - Output DTOs  
- `*Query` - Search/filter DTOs
- `Create*` - Creation input DTOs
- `Update*` - Update input DTOs

### File Organization
```
src/
   server/
      db/           # Database schemas, migrations, connection
      models/       # Business logic and domain entities
      repositories/ # Data access layer
      services/     # Complex business operations
      dto/          # Data transfer objects
      serializers/  # Data transformation layer
      api/          # HTTP endpoints (future)
   client/           # Frontend application
```

---

*This document is living and should be updated as the project evolves and new patterns emerge.*