import pytest
import tempfile
import os
import sqlite3
import json
from datetime import datetime, timedelta
from unittest.mock import Mock, patch
import sys

# Add src to path for imports
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '../../src'))

@pytest.fixture(scope="session")
def test_database():
    """Create a test database for the session"""
    db_fd, db_path = tempfile.mkstemp()
    
    # Create database schema
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    # Items table
    cursor.execute('''
        CREATE TABLE items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT UNIQUE NOT NULL,
            avg_price REAL NOT NULL,
            category TEXT DEFAULT 'unknown',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    # Systems table
    cursor.execute('''
        CREATE TABLE systems (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT UNIQUE NOT NULL,
            coordinates TEXT UNIQUE NOT NULL,
            economy_type TEXT,
            conflict_level TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    # Prices table
    cursor.execute('''
        CREATE TABLE prices (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            item_id INTEGER NOT NULL,
            system_id INTEGER NOT NULL,
            buy_price REAL NOT NULL,
            sell_price REAL NOT NULL,
            timestamp DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (item_id) REFERENCES items (id) ON DELETE CASCADE,
            FOREIGN KEY (system_id) REFERENCES systems (id) ON DELETE CASCADE
        )
    ''')
    
    # Create indexes for performance
    cursor.execute('CREATE INDEX idx_prices_item_id ON prices(item_id)')
    cursor.execute('CREATE INDEX idx_prices_system_id ON prices(system_id)')
    cursor.execute('CREATE INDEX idx_prices_timestamp ON prices(timestamp)')
    
    conn.commit()
    conn.close()
    
    yield db_path
    
    # Cleanup
    os.close(db_fd)
    os.unlink(db_path)

@pytest.fixture
def database_connection(test_database):
    """Provide a fresh database connection for each test"""
    conn = sqlite3.connect(test_database)
    conn.row_factory = sqlite3.Row  # Enable column access by name
    yield conn
    conn.close()

@pytest.fixture
def sample_items():
    """Sample item data for testing"""
    return [
        {'name': 'Copper', 'avg_price': 45, 'category': 'raw'},
        {'name': 'Activated Copper', 'avg_price': 450, 'category': 'crafted'},
        {'name': 'Gold', 'avg_price': 300, 'category': 'rare'},
        {'name': 'Platinum', 'avg_price': 800, 'category': 'rare'},
        {'name': 'Carbon', 'avg_price': 15, 'category': 'raw'}
    ]

@pytest.fixture
def sample_systems():
    """Sample system data for testing"""
    return [
        {'name': 'Alpha Centauri', 'coordinates': '0x1234567890ABCDEF', 'economy_type': 'Trading', 'conflict_level': 'Low'},
        {'name': 'Beta Station', 'coordinates': '0x2345678901BCDEF0', 'economy_type': 'Manufacturing', 'conflict_level': 'Medium'},
        {'name': 'Gamma Outpost', 'coordinates': '0x3456789012CDEF01', 'economy_type': 'Mining', 'conflict_level': 'High'},
        {'name': 'Delta Hub', 'coordinates': '0x456789023DEF012', 'economy_type': 'Scientific', 'conflict_level': 'Low'}
    ]

@pytest.fixture
def populated_database(database_connection, sample_items, sample_systems):
    """Database populated with sample data"""
    cursor = database_connection.cursor()
    
    # Insert items
    item_ids = []
    for item in sample_items:
        cursor.execute(
            'INSERT INTO items (name, avg_price, category) VALUES (?, ?, ?)',
            (item['name'], item['avg_price'], item['category'])
        )
        item_ids.append(cursor.lastrowid)
    
    # Insert systems
    system_ids = []
    for system in sample_systems:
        cursor.execute(
            'INSERT INTO systems (name, coordinates, economy_type, conflict_level) VALUES (?, ?, ?, ?)',
            (system['name'], system['coordinates'], system['economy_type'], system['conflict_level'])
        )
        system_ids.append(cursor.lastrowid)
    
    # Insert sample prices
    base_time = datetime.now()
    for i, item_id in enumerate(item_ids):
        for j, system_id in enumerate(system_ids):
            # Not every item has prices in every system
            if (i + j) % 3 != 2:  # Skip about 1/3 of combinations
                buy_price = sample_items[i]['avg_price'] * 0.9
                sell_price = sample_items[i]['avg_price'] * 1.1
                timestamp = base_time - timedelta(days=j, hours=i)
                
                cursor.execute('''
                    INSERT INTO prices (item_id, system_id, buy_price, sell_price, timestamp)
                    VALUES (?, ?, ?, ?, ?)
                ''', (item_id, system_id, buy_price, sell_price, timestamp))
    
    database_connection.commit()
    
    return {
        'connection': database_connection,
        'item_ids': item_ids,
        'system_ids': system_ids,
        'items': sample_items,
        'systems': sample_systems
    }

@pytest.fixture
def mock_api_client():
    """Mock API client for testing"""
    client = Mock()
    
    # Configure common API responses
    client.get.return_value = Mock(status_code=200, json=lambda: {'data': 'test'})
    client.post.return_value = Mock(status_code=201, json=lambda: {'id': 1, 'message': 'created'})
    client.put.return_value = Mock(status_code=200, json=lambda: {'message': 'updated'})
    client.delete.return_value = Mock(status_code=204)
    
    return client

@pytest.fixture
def mock_cache():
    """Mock cache for testing"""
    cache = {}
    
    def get(key):
        return cache.get(key)
    
    def set(key, value, ttl=None):
        cache[key] = value
        return True
    
    def delete(key):
        if key in cache:
            del cache[key]
            return True
        return False
    
    def clear():
        cache.clear()
        return True
    
    mock = Mock()
    mock.get = get
    mock.set = set
    mock.delete = delete
    mock.clear = clear
    mock._cache = cache  # For testing purposes
    
    return mock

@pytest.fixture
def test_data_files(tmp_path):
    """Create temporary test data files"""
    # Sample JSON export file
    json_data = {
        "items": [
            {"id": 1, "name": "Test Item", "avg_price": 100}
        ],
        "systems": [
            {"id": 1, "name": "Test System", "coordinates": "0x1111"}
        ],
        "prices": [
            {"item_id": 1, "system_id": 1, "buy_price": 90, "sell_price": 110}
        ]
    }
    
    json_file = tmp_path / "test_export.json"
    json_file.write_text(json.dumps(json_data, indent=2))
    
    # Sample CSV file
    csv_data = """name,avg_price,category
Copper,45,raw
Gold,300,rare
Silver,150,rare"""
    
    csv_file = tmp_path / "test_items.csv"
    csv_file.write_text(csv_data)
    
    return {
        'json_file': str(json_file),
        'csv_file': str(csv_file),
        'temp_dir': str(tmp_path)
    }

@pytest.fixture
def performance_monitor():
    """Monitor performance metrics during tests"""
    import time
    import psutil
    import threading
    
    metrics = {
        'start_time': None,
        'end_time': None,
        'peak_memory': 0,
        'avg_cpu': [],
        'monitoring': False
    }
    
    def start_monitoring():
        metrics['start_time'] = time.time()
        metrics['monitoring'] = True
        
        def monitor():
            process = psutil.Process()
            while metrics['monitoring']:
                try:
                    memory_mb = process.memory_info().rss / 1024 / 1024
                    cpu_percent = process.cpu_percent()
                    
                    metrics['peak_memory'] = max(metrics['peak_memory'], memory_mb)
                    if cpu_percent > 0:  # Only record non-zero CPU readings
                        metrics['avg_cpu'].append(cpu_percent)
                    
                    time.sleep(0.1)  # Sample every 100ms
                except (psutil.NoSuchProcess, psutil.AccessDenied):
                    break
        
        monitor_thread = threading.Thread(target=monitor, daemon=True)
        monitor_thread.start()
    
    def stop_monitoring():
        metrics['end_time'] = time.time()
        metrics['monitoring'] = False
        
        return {
            'duration': metrics['end_time'] - metrics['start_time'] if metrics['start_time'] else 0,
            'peak_memory_mb': metrics['peak_memory'],
            'avg_cpu_percent': sum(metrics['avg_cpu']) / len(metrics['avg_cpu']) if metrics['avg_cpu'] else 0
        }
    
    monitor = Mock()
    monitor.start = start_monitoring
    monitor.stop = stop_monitoring
    monitor.metrics = metrics
    
    return monitor

@pytest.fixture(autouse=True)
def cleanup_test_environment():
    """Automatically cleanup after each test"""
    yield
    
    # Clear any global state, close connections, etc.
    # This runs after each test automatically

# Markers for different test types
def pytest_configure(config):
    """Configure pytest markers"""
    config.addinivalue_line("markers", "unit: Unit tests")
    config.addinivalue_line("markers", "integration: Integration tests") 
    config.addinivalue_line("markers", "e2e: End-to-end tests")
    config.addinivalue_line("markers", "slow: Slow running tests")
    config.addinivalue_line("markers", "database: Tests requiring database")
    config.addinivalue_line("markers", "api: API tests")
    config.addinivalue_line("markers", "performance: Performance tests")
    config.addinivalue_line("markers", "accessibility: Accessibility tests")

# Custom test result collection
def pytest_collection_modifyitems(config, items):
    """Modify test collection"""
    # Add slow marker to performance tests
    for item in items:
        if "performance" in item.nodeid or "test_performance" in item.name:
            item.add_marker(pytest.mark.slow)
        
        # Add database marker to tests that use database fixtures
        if any(fixture in item.fixturenames for fixture in ['database_connection', 'populated_database']):
            item.add_marker(pytest.mark.database)

# Skip markers based on command line options
def pytest_runtest_setup(item):
    """Setup for each test run"""
    # Skip slow tests unless specifically requested
    if "slow" in item.keywords and not item.config.getoption("--runslow", default=False):
        pytest.skip("need --runslow option to run")

def pytest_addoption(parser):
    """Add custom command line options"""
    parser.addoption(
        "--runslow", 
        action="store_true", 
        default=False, 
        help="run slow tests"
    )
    parser.addoption(
        "--database-url",
        action="store",
        default=None,
        help="Database URL for integration tests"
    )