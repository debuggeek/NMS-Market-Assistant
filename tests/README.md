# No Man's Sky Market Assistant - Test Suite

This directory contains the comprehensive test suite for the No Man's Sky Market Assistant application.

## Test Structure

```
tests/
├── unit/                   # Unit tests
│   ├── database/          # Database layer tests
│   ├── business_logic/    # Business logic tests
│   └── api/              # API layer tests
├── integration/           # Integration tests
├── e2e/                  # End-to-end tests
├── config/               # Test configuration
├── fixtures/             # Test data and fixtures
└── README.md            # This file
```

## Test Categories

### Unit Tests (`tests/unit/`)
- **Database Layer**: Item, system, and price management
- **Business Logic**: Price analysis, trade routes, data validation
- **API Layer**: CRUD operations, endpoints, validation

### Integration Tests (`tests/integration/`)
- Database integration and transactions
- External data sources (save files, APIs)
- User interface components

### End-to-End Tests (`tests/e2e/`)
- Complete user workflows
- User experience scenarios
- Performance testing
- Accessibility compliance

## Running Tests

### Quick Start
```bash
# Run all tests
python tests/run_tests.py

# Run specific test categories
python tests/run_tests.py --unit
python tests/run_tests.py --integration
python tests/run_tests.py --e2e
python tests/run_tests.py --performance
```

### Using pytest directly
```bash
# Install dependencies
pip install pytest pytest-cov pytest-mock

# Run all tests
pytest tests/

# Run with coverage
pytest tests/ --cov=src --cov-report=html

# Run specific markers
pytest -m unit
pytest -m integration
pytest -m e2e
pytest -m slow --runslow
```

## Test Configuration

### Markers
- `unit`: Unit tests
- `integration`: Integration tests  
- `e2e`: End-to-end tests
- `slow`: Slow running tests
- `database`: Tests requiring database
- `api`: API tests
- `performance`: Performance tests
- `accessibility`: Accessibility tests

### Environment Variables
- `DATABASE_URL`: Test database connection string
- `API_BASE_URL`: API endpoint for integration tests
- `TEST_DATA_DIR`: Directory for test fixtures

## Test Data and Fixtures

### Sample Data (`tests/fixtures/sample_data.json`)
Complete dataset including:
- Items (raw materials, crafted goods)
- Systems (coordinates, economy types)
- Prices (historical data)
- Trade routes
- Market analysis

### Test Save Data (`tests/fixtures/test_save_data.json`)
Simulated No Man's Sky save file data for testing:
- Player information
- Discovered systems
- Known products
- Trading history

### Fixtures (`tests/config/conftest.py`)
- `test_database`: SQLite test database
- `populated_database`: Database with sample data
- `mock_api_client`: Mock API client
- `performance_monitor`: Performance metrics

## Performance Testing

Performance tests cover:
- **Large Dataset**: 10K items, 1K systems, 50K prices
- **Concurrent Access**: Multiple user simulation
- **Route Calculation**: Complex optimization algorithms
- **Search Performance**: Fast search across large datasets

Performance benchmarks:
- Data loading: <2 seconds for full dataset
- Search queries: <100ms average response time
- Route calculation: <1 second for standard routes
- Concurrent users: 10+ users without degradation

## Coverage Goals

- **Minimum**: 80% code coverage
- **Target**: 90% code coverage
- **Critical paths**: 100% coverage required

## Test Development Guidelines

### Writing Tests
1. Follow AAA pattern: Arrange, Act, Assert
2. Use descriptive test names
3. Test both happy path and edge cases
4. Mock external dependencies
5. Use fixtures for common setup

### Test Organization
- Group related tests in classes
- Use setup/teardown methods appropriately
- Keep tests independent and isolated
- Prefer smaller, focused tests

### Performance Tests
- Set realistic performance expectations
- Test with representative data sizes
- Monitor memory usage and response times
- Include concurrency testing

## Continuous Integration

Tests are designed to run in CI/CD environments:
- GitHub Actions compatible
- Docker container support
- Parallel execution support
- Artifact generation (coverage, reports)

## Troubleshooting

### Common Issues

**Tests fail with import errors:**
```bash
export PYTHONPATH="${PYTHONPATH}:$(pwd)/src"
```

**Database tests fail:**
- Check database permissions
- Ensure SQLite is available
- Verify test database cleanup

**Performance tests timeout:**
- Use `--runslow` flag
- Check system resources
- Reduce dataset size for local testing

**Coverage reports missing:**
```bash
pytest --cov=src --cov-report=html --cov-report=term
```

## Contributing

When adding new features:
1. Write tests first (TDD approach)
2. Ensure all test categories are covered
3. Update fixtures if needed
4. Add performance tests for complex features
5. Maintain documentation

## Test Metrics

Current test suite metrics:
- **Unit Tests**: 150+ test cases
- **Integration Tests**: 50+ test scenarios  
- **E2E Tests**: 25+ complete workflows
- **Performance Tests**: 15+ benchmark tests
- **Total Coverage**: Target 90%+
- **Execution Time**: <5 minutes full suite