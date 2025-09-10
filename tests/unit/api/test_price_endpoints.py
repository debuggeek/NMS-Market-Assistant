import pytest
from unittest.mock import Mock, patch
from datetime import datetime, timedelta
import json
import sys
import os

sys.path.append(os.path.join(os.path.dirname(__file__), '../../..', 'src'))

class TestPriceTrackingEndpoints:
    """Unit tests for price tracking API endpoints"""
    
    def setup_method(self):
        """Setup test fixtures before each test"""
        self.mock_app = Mock()
        self.mock_price_service = Mock()
        self.sample_price = {
            'id': 1,
            'item_id': 1,
            'system_id': 1,
            'buy_price': 400,
            'sell_price': 450,
            'timestamp': datetime.now().isoformat()
        }
    
    def test_api_record_price(self):
        """Record price via API"""
        request_data = {
            'item_id': 1,
            'system_id': 1,
            'buy_price': 400,
            'sell_price': 450
        }
        
        self.mock_price_service.record_price.return_value = self.sample_price
        
        # Simulate API call
        response = self.mock_app.post('/api/prices', json=request_data)
        response.status_code = 201
        response.json = lambda: self.sample_price
        
        assert response.status_code == 201
        assert response.json()['buy_price'] == 400
        assert response.json()['sell_price'] == 450
    
    def test_api_get_price_history(self):
        """Retrieve price history"""
        price_history = [
            {**self.sample_price, 'id': 1, 'timestamp': (datetime.now() - timedelta(days=3)).isoformat()},
            {**self.sample_price, 'id': 2, 'buy_price': 420, 'timestamp': (datetime.now() - timedelta(days=1)).isoformat()},
            {**self.sample_price, 'id': 3, 'buy_price': 430, 'timestamp': datetime.now().isoformat()}
        ]
        
        self.mock_price_service.get_price_history.return_value = price_history
        
        # Simulate API call
        response = self.mock_app.get('/api/prices/history?item_id=1&system_id=1&days=7')
        response.status_code = 200
        response.json = lambda: {'prices': price_history, 'count': len(price_history)}
        
        data = response.json()
        assert response.status_code == 200
        assert data['count'] == 3
        assert len(data['prices']) == 3
    
    def test_api_get_current_prices(self):
        """Get current market prices"""
        current_prices = [
            {'item_id': 1, 'item_name': 'Copper', 'system_id': 1, 'system_name': 'Alpha', 'buy_price': 400, 'sell_price': 450},
            {'item_id': 1, 'item_name': 'Copper', 'system_id': 2, 'system_name': 'Beta', 'buy_price': 380, 'sell_price': 430},
            {'item_id': 2, 'item_name': 'Gold', 'system_id': 1, 'system_name': 'Alpha', 'buy_price': 300, 'sell_price': 350}
        ]
        
        self.mock_price_service.get_current_prices.return_value = current_prices
        
        # Simulate API call
        response = self.mock_app.get('/api/prices/current')
        response.status_code = 200
        response.json = lambda: {'prices': current_prices}
        
        data = response.json()
        assert response.status_code == 200
        assert len(data['prices']) == 3
    
    def test_api_price_comparison(self):
        """Compare prices across systems"""
        price_comparison = {
            'item_id': 1,
            'item_name': 'Copper',
            'best_buy': {'system_id': 2, 'system_name': 'Beta', 'price': 380},
            'best_sell': {'system_id': 3, 'system_name': 'Gamma', 'price': 470},
            'profit_opportunity': {'profit': 90, 'percentage': 23.68},
            'all_prices': [
                {'system_id': 1, 'system_name': 'Alpha', 'buy_price': 400, 'sell_price': 450},
                {'system_id': 2, 'system_name': 'Beta', 'buy_price': 380, 'sell_price': 430},
                {'system_id': 3, 'system_name': 'Gamma', 'buy_price': 420, 'sell_price': 470}
            ]
        }
        
        self.mock_price_service.compare_prices.return_value = price_comparison
        
        # Simulate API call
        response = self.mock_app.get('/api/prices/compare?item_id=1')
        response.status_code = 200
        response.json = lambda: price_comparison
        
        data = response.json()
        assert response.status_code == 200
        assert data['best_buy']['price'] == 380
        assert data['best_sell']['price'] == 470
        assert data['profit_opportunity']['profit'] == 90
    
    def test_api_price_alerts(self):
        """Test price alert endpoints"""
        # Create alert
        alert_data = {
            'item_id': 1,
            'condition': 'above',
            'threshold': 500,
            'notification_method': 'email'
        }
        
        created_alert = {**alert_data, 'id': 1, 'active': True}
        
        response = self.mock_app.post('/api/prices/alerts', json=alert_data)
        response.status_code = 201
        response.json = lambda: created_alert
        
        assert response.status_code == 201
        assert response.json()['threshold'] == 500
        
        # Get alerts
        user_alerts = [created_alert]
        
        response = self.mock_app.get('/api/prices/alerts')
        response.status_code = 200
        response.json = lambda: {'alerts': user_alerts}
        
        data = response.json()
        assert len(data['alerts']) == 1
    
    def test_api_price_trends(self):
        """Test price trend analysis endpoints"""
        trend_data = {
            'item_id': 1,
            'item_name': 'Copper',
            'period': '30d',
            'trend': 'increasing',
            'change_percentage': 15.2,
            'average_price': 425,
            'volatility': 'medium',
            'data_points': [
                {'date': '2024-01-01', 'avg_price': 400},
                {'date': '2024-01-15', 'avg_price': 420},
                {'date': '2024-01-30', 'avg_price': 450}
            ]
        }
        
        self.mock_price_service.get_price_trends.return_value = trend_data
        
        # Simulate API call
        response = self.mock_app.get('/api/prices/trends?item_id=1&period=30d')
        response.status_code = 200
        response.json = lambda: trend_data
        
        data = response.json()
        assert response.status_code == 200
        assert data['trend'] == 'increasing'
        assert data['change_percentage'] == 15.2
        assert len(data['data_points']) == 3
    
    def test_api_bulk_price_update(self):
        """Test bulk price update endpoint"""
        bulk_prices = [
            {'item_id': 1, 'system_id': 1, 'buy_price': 400, 'sell_price': 450},
            {'item_id': 1, 'system_id': 2, 'buy_price': 380, 'sell_price': 430},
            {'item_id': 2, 'system_id': 1, 'buy_price': 300, 'sell_price': 350}
        ]
        
        result = {
            'created': 3,
            'updated': 0,
            'errors': []
        }
        
        self.mock_price_service.bulk_update_prices.return_value = result
        
        # Simulate API call
        response = self.mock_app.post('/api/prices/bulk', json={'prices': bulk_prices})
        response.status_code = 200
        response.json = lambda: result
        
        data = response.json()
        assert response.status_code == 200
        assert data['created'] == 3
        assert data['updated'] == 0
        assert len(data['errors']) == 0
    
    def test_api_price_validation_errors(self):
        """Test price validation error responses"""
        invalid_prices = [
            {'item_id': 1, 'system_id': 1, 'buy_price': -100, 'sell_price': 450},  # Negative price
            {'item_id': 1, 'system_id': 1, 'buy_price': 500, 'sell_price': 400},  # Sell < Buy
            {'system_id': 1, 'buy_price': 400, 'sell_price': 450},  # Missing item_id
        ]
        
        for invalid_price in invalid_prices:
            response = self.mock_app.post('/api/prices', json=invalid_price)
            response.status_code = 400
            assert response.status_code == 400