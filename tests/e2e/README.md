# End-to-End Tests

This directory contains end-to-end tests for the No Man's Sky Market Assistant application.

## Structure

- `api/` - API endpoint tests
- `workflows/` - User workflow tests  
- `scenarios/` - Trading scenario tests

## Future Implementation

E2E tests will be implemented in later phases when:
- API endpoints are built (Task 3.1)
- Frontend components are created (Task 4.2)
- Core user workflows are defined

## Test Types to Implement

### API Tests
- Item CRUD operations
- System CRUD operations
- Price CRUD operations
- Trade route calculations
- Data validation and error handling

### User Workflow Tests
- Price entry workflow
- Trade route planning workflow
- Market analysis workflow
- Data import/export workflow

### Trading Scenario Tests
- Multi-system profit optimization
- Time-based price tracking
- Market trend analysis
- Coordinate conversion utilities

## Tools to Use

- Playwright or Cypress for browser automation
- Supertest for API testing
- Mock data from fixtures/
- Database seeding for consistent test states