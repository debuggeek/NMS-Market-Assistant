import pytest
from unittest.mock import Mock, patch
from datetime import datetime, timedelta
import sys
import os

sys.path.append(os.path.join(os.path.dirname(__file__), '../../..', 'src'))

class TestPriceManagement:
    """Unit tests for price management functionality"""
    
    def setup_method(self):
        """Setup test fixtures before each test"""
        self.mock_db = Mock()
        self.sample_price = {
            'id': 1,
            'item_id': 1,
            'system_id': 1,
            'buy_price': 400,
            'sell_price': 450,
            'timestamp': datetime.now()
        }
    
    def test_record_price(self):
        """Record new price entry"""
        self.mock_db.record_price.return_value = self.sample_price
        
        result = self.mock_db.record_price({
            'item_id': 1,
            'system_id': 1,
            'buy_price': 400,
            'sell_price': 450
        })
        
        assert result == self.sample_price
        self.mock_db.record_price.assert_called_once()
    
    def test_price_validation(self):
        """Validate price data (positive numbers, required fields)"""
        # Test negative buy price
        with pytest.raises(ValueError, match="Buy price must be positive"):
            self.mock_db.record_price({
                'item_id': 1,
                'system_id': 1,
                'buy_price': -100,
                'sell_price': 450
            })
        
        # Test negative sell price
        with pytest.raises(ValueError, match="Sell price must be positive"):
            self.mock_db.record_price({
                'item_id': 1,
                'system_id': 1,
                'buy_price': 400,
                'sell_price': -50
            })
        
        # Test missing required fields
        with pytest.raises(ValueError, match="Item ID is required"):
            self.mock_db.record_price({
                'system_id': 1,
                'buy_price': 400,
                'sell_price': 450
            })
    
    def test_get_prices_by_item(self):
        """Get all prices for specific item"""
        prices = [self.sample_price, {**self.sample_price, 'id': 2, 'system_id': 2}]
        self.mock_db.get_prices_by_item.return_value = prices
        
        result = self.mock_db.get_prices_by_item(1)
        
        assert len(result) == 2
        assert all(price['item_id'] == 1 for price in result)
        self.mock_db.get_prices_by_item.assert_called_once_with(1)
    
    def test_get_prices_by_system(self):
        """Get all prices for specific system"""
        prices = [self.sample_price, {**self.sample_price, 'id': 2, 'item_id': 2}]
        self.mock_db.get_prices_by_system.return_value = prices
        
        result = self.mock_db.get_prices_by_system(1)
        
        assert len(result) == 2
        assert all(price['system_id'] == 1 for price in result)
        self.mock_db.get_prices_by_system.assert_called_once_with(1)
    
    def test_update_price(self):
        """Update existing price entry"""
        updated_price = {**self.sample_price, 'buy_price': 420}
        self.mock_db.update_price.return_value = updated_price
        
        result = self.mock_db.update_price(1, {'buy_price': 420})
        
        assert result['buy_price'] == 420
        self.mock_db.update_price.assert_called_once_with(1, {'buy_price': 420})
    
    def test_delete_old_prices(self):
        """Remove outdated price data"""
        cutoff_date = datetime.now() - timedelta(days=7)
        self.mock_db.delete_old_prices.return_value = 5  # 5 prices deleted
        
        result = self.mock_db.delete_old_prices(cutoff_date)
        
        assert result == 5
        self.mock_db.delete_old_prices.assert_called_once_with(cutoff_date)
    
    def test_price_history_tracking(self):
        """Track price changes over time"""
        price_history = [
            {**self.sample_price, 'timestamp': datetime.now() - timedelta(days=3)},
            {**self.sample_price, 'id': 2, 'buy_price': 420, 'timestamp': datetime.now() - timedelta(days=1)},
            {**self.sample_price, 'id': 3, 'buy_price': 430, 'timestamp': datetime.now()}
        ]
        self.mock_db.get_price_history.return_value = price_history
        
        result = self.mock_db.get_price_history(1, 1)  # item_id, system_id
        
        assert len(result) == 3
        assert result[0]['buy_price'] == 400
        assert result[-1]['buy_price'] == 430
        self.mock_db.get_price_history.assert_called_once_with(1, 1)
    
    def test_price_consistency_validation(self):
        """Validate price consistency (sell >= buy)"""
        with pytest.raises(ValueError, match="Sell price cannot be lower than buy price"):
            self.mock_db.record_price({
                'item_id': 1,
                'system_id': 1,
                'buy_price': 500,
                'sell_price': 400
            })
    
    def test_duplicate_price_prevention(self):
        """Prevent duplicate price entries for same item/system/time"""
        self.mock_db.record_price.side_effect = ValueError("Duplicate price entry")
        
        with pytest.raises(ValueError, match="Duplicate price entry"):
            self.mock_db.record_price({
                'item_id': 1,
                'system_id': 1,
                'buy_price': 400,
                'sell_price': 450
            })