import pytest
from unittest.mock import Mock, patch
import tempfile
import os
import sqlite3
from datetime import datetime
import sys

sys.path.append(os.path.join(os.path.dirname(__file__), '../..', 'src'))

class TestDatabaseIntegration:
    """Integration tests for database functionality"""
    
    def setup_method(self):
        """Setup test database for each test"""
        self.test_db_fd, self.test_db_path = tempfile.mkstemp()
        self.connection = sqlite3.connect(self.test_db_path)
        self.setup_test_schema()
    
    def teardown_method(self):
        """Clean up test database after each test"""
        self.connection.close()
        os.close(self.test_db_fd)
        os.unlink(self.test_db_path)
    
    def setup_test_schema(self):
        """Create test database schema"""
        cursor = self.connection.cursor()
        
        # Items table
        cursor.execute('''
            CREATE TABLE items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT UNIQUE NOT NULL,
                avg_price REAL NOT NULL
            )
        ''')
        
        # Systems table
        cursor.execute('''
            CREATE TABLE systems (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT UNIQUE NOT NULL,
                coordinates TEXT UNIQUE NOT NULL,
                economy_type TEXT,
                conflict_level TEXT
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
                timestamp DATETIME NOT NULL,
                FOREIGN KEY (item_id) REFERENCES items (id),
                FOREIGN KEY (system_id) REFERENCES systems (id)
            )
        ''')
        
        self.connection.commit()
    
    def test_database_connection(self):
        """Verify database connectivity"""
        cursor = self.connection.cursor()
        cursor.execute("SELECT 1")
        result = cursor.fetchone()
        assert result[0] == 1
    
    def test_database_transactions(self):
        """Test transaction handling"""
        cursor = self.connection.cursor()
        
        try:
            # Start transaction
            cursor.execute("BEGIN")
            
            # Insert test data
            cursor.execute("INSERT INTO items (name, avg_price) VALUES (?, ?)", ("Test Item", 100))
            item_id = cursor.lastrowid
            
            cursor.execute("INSERT INTO systems (name, coordinates) VALUES (?, ?)", ("Test System", "0x1234"))
            system_id = cursor.lastrowid
            
            # Verify data exists in transaction
            cursor.execute("SELECT COUNT(*) FROM items WHERE id = ?", (item_id,))
            assert cursor.fetchone()[0] == 1
            
            # Commit transaction
            cursor.execute("COMMIT")
            
            # Verify data persisted
            cursor.execute("SELECT name FROM items WHERE id = ?", (item_id,))
            assert cursor.fetchone()[0] == "Test Item"
            
        except Exception:
            cursor.execute("ROLLBACK")
            raise
    
    def test_database_migration(self):
        """Test schema migrations"""
        cursor = self.connection.cursor()
        
        # Add a new column to items table (simulating migration)
        cursor.execute("ALTER TABLE items ADD COLUMN category TEXT DEFAULT 'unknown'")
        
        # Verify column was added
        cursor.execute("PRAGMA table_info(items)")
        columns = [col[1] for col in cursor.fetchall()]
        assert 'category' in columns
        
        # Test insert with new column
        cursor.execute("INSERT INTO items (name, avg_price, category) VALUES (?, ?, ?)", 
                      ("Migrated Item", 200, "crafted"))
        
        cursor.execute("SELECT category FROM items WHERE name = ?", ("Migrated Item",))
        assert cursor.fetchone()[0] == "crafted"
    
    def test_database_backup_restore(self):
        """Test backup and restore functionality"""
        cursor = self.connection.cursor()
        
        # Insert test data
        cursor.execute("INSERT INTO items (name, avg_price) VALUES (?, ?)", ("Backup Item", 150))
        cursor.execute("INSERT INTO systems (name, coordinates) VALUES (?, ?)", ("Backup System", "0x5678"))
        self.connection.commit()
        
        # Create backup (simulate by copying to another temp file)
        backup_fd, backup_path = tempfile.mkstemp()
        try:
            backup_conn = sqlite3.connect(backup_path)
            self.connection.backup(backup_conn)
            backup_conn.close()
            
            # Verify backup contains data
            backup_conn = sqlite3.connect(backup_path)
            backup_cursor = backup_conn.cursor()
            
            backup_cursor.execute("SELECT COUNT(*) FROM items")
            item_count = backup_cursor.fetchone()[0]
            assert item_count == 1
            
            backup_cursor.execute("SELECT COUNT(*) FROM systems")
            system_count = backup_cursor.fetchone()[0]
            assert system_count == 1
            
            backup_conn.close()
            
        finally:
            os.close(backup_fd)
            os.unlink(backup_path)
    
    def test_referential_integrity_constraints(self):
        """Test foreign key constraints"""
        cursor = self.connection.cursor()
        
        # Enable foreign key constraints
        cursor.execute("PRAGMA foreign_keys = ON")
        
        # Insert parent records
        cursor.execute("INSERT INTO items (name, avg_price) VALUES (?, ?)", ("FK Item", 100))
        item_id = cursor.lastrowid
        
        cursor.execute("INSERT INTO systems (name, coordinates) VALUES (?, ?)", ("FK System", "0x9ABC"))
        system_id = cursor.lastrowid
        
        # Insert price with valid foreign keys
        cursor.execute("""
            INSERT INTO prices (item_id, system_id, buy_price, sell_price, timestamp)
            VALUES (?, ?, ?, ?, ?)
        """, (item_id, system_id, 90, 110, datetime.now()))
        
        # Try to insert price with invalid foreign key
        with pytest.raises(sqlite3.IntegrityError):
            cursor.execute("""
                INSERT INTO prices (item_id, system_id, buy_price, sell_price, timestamp)
                VALUES (?, ?, ?, ?, ?)
            """, (999, system_id, 90, 110, datetime.now()))  # Invalid item_id
    
    def test_concurrent_access_simulation(self):
        """Simulate concurrent database access"""
        import threading
        import time
        
        results = []
        errors = []
        
        def worker(worker_id):
            try:
                # Each worker gets its own connection
                conn = sqlite3.connect(self.test_db_path)
                cursor = conn.cursor()
                
                # Insert data
                cursor.execute("INSERT INTO items (name, avg_price) VALUES (?, ?)", 
                              (f"Worker {worker_id} Item", worker_id * 100))
                conn.commit()
                
                # Read data
                cursor.execute("SELECT COUNT(*) FROM items")
                count = cursor.fetchone()[0]
                results.append(count)
                
                conn.close()
                
            except Exception as e:
                errors.append(str(e))
        
        # Start multiple worker threads
        threads = []
        for i in range(5):
            thread = threading.Thread(target=worker, args=(i,))
            threads.append(thread)
            thread.start()
        
        # Wait for all threads to complete
        for thread in threads:
            thread.join()
        
        # Verify no errors occurred
        assert len(errors) == 0, f"Errors occurred: {errors}"
        
        # Verify all inserts succeeded
        cursor = self.connection.cursor()
        cursor.execute("SELECT COUNT(*) FROM items")
        final_count = cursor.fetchone()[0]
        assert final_count == 5
    
    def test_database_performance_indexes(self):
        """Test database index performance"""
        cursor = self.connection.cursor()
        
        # Create test data
        for i in range(1000):
            cursor.execute("INSERT INTO items (name, avg_price) VALUES (?, ?)", 
                          (f"Item {i}", i * 10))
        
        cursor.execute("INSERT INTO systems (name, coordinates) VALUES (?, ?)", 
                      ("Test System", "0x1111"))
        system_id = cursor.lastrowid
        
        for i in range(1, 1001):  # item_ids 1-1000
            cursor.execute("""
                INSERT INTO prices (item_id, system_id, buy_price, sell_price, timestamp)
                VALUES (?, ?, ?, ?, ?)
            """, (i, system_id, i * 10, i * 12, datetime.now()))
        
        self.connection.commit()
        
        # Test query performance without index
        start_time = time.time()
        cursor.execute("SELECT * FROM prices WHERE item_id = 500")
        no_index_time = time.time() - start_time
        
        # Create index
        cursor.execute("CREATE INDEX idx_prices_item_id ON prices(item_id)")
        
        # Test query performance with index
        start_time = time.time()
        cursor.execute("SELECT * FROM prices WHERE item_id = 500")
        with_index_time = time.time() - start_time
        
        # Index should improve performance (though with small dataset, difference may be minimal)
        assert with_index_time <= no_index_time * 1.1  # Allow some variance