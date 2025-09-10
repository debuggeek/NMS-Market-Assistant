import pytest
from unittest.mock import Mock, patch
from datetime import datetime, timedelta
import sys
import os

sys.path.append(os.path.join(os.path.dirname(__file__), '../../..', 'src'))

class TestDataValidation:
    """Unit tests for data validation functionality"""
    
    def setup_method(self):
        """Setup test fixtures before each test"""
        self.mock_validator = Mock()
        self.current_time = datetime.now()
    
    def test_duplicate_price_prevention(self):
        """Prevent duplicate price entries"""
        existing_prices = [
            {
                'item_id': 1,
                'system_id': 1,
                'timestamp': self.current_time,
                'buy_price': 400
            }
        ]
        
        new_price = {
            'item_id': 1,
            'system_id': 1,
            'timestamp': self.current_time,
            'buy_price': 410
        }
        
        def is_duplicate(new_price, existing_prices, tolerance_minutes=60):
            for existing in existing_prices:
                if (existing['item_id'] == new_price['item_id'] and
                    existing['system_id'] == new_price['system_id']):
                    time_diff = abs((existing['timestamp'] - new_price['timestamp']).total_seconds() / 60)
                    if time_diff < tolerance_minutes:
                        return True
            return False
        
        assert is_duplicate(new_price, existing_prices) is True
        
        # Test with different timestamp (outside tolerance)
        new_price['timestamp'] = self.current_time + timedelta(hours=2)
        assert is_duplicate(new_price, existing_prices) is False
    
    def test_data_consistency_checks(self):
        """Ensure referential integrity"""
        # Mock database tables
        items = [{'id': 1, 'name': 'Copper'}, {'id': 2, 'name': 'Gold'}]
        systems = [{'id': 1, 'name': 'Alpha'}, {'id': 2, 'name': 'Beta'}]
        prices = [
            {'item_id': 1, 'system_id': 1, 'buy_price': 400},
            {'item_id': 3, 'system_id': 2, 'buy_price': 500},  # Invalid item_id
            {'item_id': 2, 'system_id': 5, 'buy_price': 300}   # Invalid system_id
        ]
        
        def validate_referential_integrity(prices, items, systems):
            item_ids = {item['id'] for item in items}
            system_ids = {system['id'] for system in systems}
            
            invalid_prices = []
            for price in prices:
                if price['item_id'] not in item_ids:
                    invalid_prices.append(('invalid_item', price))
                elif price['system_id'] not in system_ids:
                    invalid_prices.append(('invalid_system', price))
            
            return invalid_prices
        
        invalid_data = validate_referential_integrity(prices, items, systems)
        assert len(invalid_data) == 2
        assert invalid_data[0][0] == 'invalid_item'
        assert invalid_data[1][0] == 'invalid_system'
    
    def test_price_age_validation(self):
        """Flag outdated price data"""
        prices = [
            {'id': 1, 'timestamp': self.current_time, 'age_days': 0},
            {'id': 2, 'timestamp': self.current_time - timedelta(days=3), 'age_days': 3},
            {'id': 3, 'timestamp': self.current_time - timedelta(days=10), 'age_days': 10}
        ]
        
        def flag_outdated_prices(prices, max_age_days=7):
            flagged = []
            for price in prices:
                age = (self.current_time - price['timestamp']).days
                if age > max_age_days:
                    flagged.append({**price, 'status': 'outdated', 'actual_age': age})
                elif age > max_age_days * 0.7:  # Warning threshold
                    flagged.append({**price, 'status': 'warning', 'actual_age': age})
                else:
                    flagged.append({**price, 'status': 'fresh', 'actual_age': age})
            
            return flagged
        
        flagged_prices = flag_outdated_prices(prices)
        assert flagged_prices[0]['status'] == 'fresh'
        assert flagged_prices[1]['status'] == 'fresh'  # 3 days < 7
        assert flagged_prices[2]['status'] == 'outdated'  # 10 days > 7
    
    def test_invalid_coordinates(self):
        """Handle invalid system coordinates"""
        test_coordinates = [
            ('0x1234567890ABCDEF', True),   # Valid hex format
            ('ABCD:1234:5678:9000', True),  # Valid coordinate format
            ('invalid_format', False),      # Invalid format
            ('', False),                    # Empty string
            (None, False),                  # None value
            ('0x' + 'G' * 16, False),      # Invalid hex characters
        ]
        
        def validate_coordinates(coord_string):
            if not coord_string:
                return False
            
            # Check hex format
            if coord_string.startswith('0x') and len(coord_string) == 18:
                try:
                    int(coord_string, 16)
                    return True
                except ValueError:
                    return False
            
            # Check colon-separated format
            if ':' in coord_string:
                parts = coord_string.split(':')
                if len(parts) == 4:
                    return all(len(part) == 4 and all(c in '0123456789ABCDEF' for c in part.upper()) for part in parts)
            
            return False
        
        for coord, expected in test_coordinates:
            result = validate_coordinates(coord)
            assert result == expected, f"Failed for coordinate: {coord}"
    
    def test_price_range_validation(self):
        """Validate price values are within reasonable ranges"""
        def validate_price_ranges(price_data, min_price=1, max_price=1000000):
            errors = []
            
            if price_data.get('buy_price', 0) < min_price:
                errors.append('buy_price_too_low')
            if price_data.get('buy_price', 0) > max_price:
                errors.append('buy_price_too_high')
            if price_data.get('sell_price', 0) < min_price:
                errors.append('sell_price_too_low')
            if price_data.get('sell_price', 0) > max_price:
                errors.append('sell_price_too_high')
            
            # Logical validation
            buy_price = price_data.get('buy_price', 0)
            sell_price = price_data.get('sell_price', 0)
            if buy_price > 0 and sell_price > 0 and sell_price < buy_price:
                errors.append('sell_lower_than_buy')
            
            return errors
        
        # Test valid prices
        valid_price = {'buy_price': 400, 'sell_price': 450}
        assert validate_price_ranges(valid_price) == []
        
        # Test invalid prices
        invalid_price = {'buy_price': 0, 'sell_price': 2000000}
        errors = validate_price_ranges(invalid_price)
        assert 'buy_price_too_low' in errors
        assert 'sell_price_too_high' in errors
        
        # Test logical error
        illogical_price = {'buy_price': 500, 'sell_price': 400}
        errors = validate_price_ranges(illogical_price)
        assert 'sell_lower_than_buy' in errors
    
    def test_system_name_validation(self):
        """Validate system names follow proper format"""
        def validate_system_name(name):
            if not name or not isinstance(name, str):
                return False
            
            # Basic length check
            if len(name) < 2 or len(name) > 50:
                return False
            
            # Check for invalid characters (allowing alphanumeric, spaces, hyphens)
            import re
            if not re.match(r'^[a-zA-Z0-9\s\-\']+$', name):
                return False
            
            return True
        
        valid_names = ['Alpha Centauri', 'System-42', "O'Brien Station"]
        invalid_names = ['', 'A', 'X' * 51, 'System@#$', None]
        
        for name in valid_names:
            assert validate_system_name(name) is True, f"Valid name rejected: {name}"
        
        for name in invalid_names:
            assert validate_system_name(name) is False, f"Invalid name accepted: {name}"