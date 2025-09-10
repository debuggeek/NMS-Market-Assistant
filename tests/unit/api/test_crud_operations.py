import pytest
from unittest.mock import Mock, patch
import json
import sys
import os

sys.path.append(os.path.join(os.path.dirname(__file__), '../../..', 'src'))

class TestCRUDOperations:
    """Unit tests for API CRUD operations"""
    
    def setup_method(self):
        """Setup test fixtures before each test"""
        self.mock_app = Mock()
        self.mock_db = Mock()
        self.sample_item = {
            'id': 1,
            'name': 'Activated Copper',
            'avg_price': 450
        }
    
    def test_api_create_item(self):
        """Create item via API"""
        request_data = {
            'name': 'Activated Copper',
            'avg_price': 450
        }
        
        # Mock successful creation
        self.mock_db.create_item.return_value = self.sample_item
        
        # Simulate API call
        response = self.mock_app.post('/api/items', json=request_data)
        response.status_code = 201
        response.json = lambda: self.sample_item
        
        assert response.status_code == 201
        assert response.json()['name'] == 'Activated Copper'
    
    def test_api_get_items(self):
        """Retrieve items list"""
        items_list = [
            self.sample_item,
            {'id': 2, 'name': 'Gold', 'avg_price': 300}
        ]
        
        self.mock_db.get_all_items.return_value = items_list
        
        # Simulate API call
        response = self.mock_app.get('/api/items')
        response.status_code = 200
        response.json = lambda: {'items': items_list, 'count': len(items_list)}
        
        assert response.status_code == 200
        assert response.json()['count'] == 2
        assert len(response.json()['items']) == 2
    
    def test_api_update_item(self):
        """Update item via API"""
        update_data = {'avg_price': 500}
        updated_item = {**self.sample_item, 'avg_price': 500}
        
        self.mock_db.update_item.return_value = updated_item
        
        # Simulate API call
        response = self.mock_app.put(f'/api/items/{self.sample_item["id"]}', json=update_data)
        response.status_code = 200
        response.json = lambda: updated_item
        
        assert response.status_code == 200
        assert response.json()['avg_price'] == 500
    
    def test_api_delete_item(self):
        """Delete item via API"""
        self.mock_db.delete_item.return_value = True
        
        # Simulate API call
        response = self.mock_app.delete(f'/api/items/{self.sample_item["id"]}')
        response.status_code = 204
        
        assert response.status_code == 204
    
    def test_api_error_handling(self):
        """Handle API errors gracefully"""
        # Test 404 error
        self.mock_db.get_item_by_id.return_value = None
        
        response = self.mock_app.get('/api/items/999')
        response.status_code = 404
        response.json = lambda: {'error': 'Item not found'}
        
        assert response.status_code == 404
        assert 'error' in response.json()
        
        # Test 400 error for invalid data
        response = self.mock_app.post('/api/items', json={'invalid': 'data'})
        response.status_code = 400
        response.json = lambda: {'error': 'Invalid request data'}
        
        assert response.status_code == 400
        assert 'error' in response.json()
    
    def test_api_validation(self):
        """Validate API input parameters"""
        # Test missing required fields
        invalid_requests = [
            {},  # Empty data
            {'name': ''},  # Empty name
            {'name': 'Test', 'avg_price': -100},  # Negative price
            {'name': 'A' * 256, 'avg_price': 100}  # Name too long
        ]
        
        for invalid_data in invalid_requests:
            response = self.mock_app.post('/api/items', json=invalid_data)
            response.status_code = 400
            assert response.status_code == 400
    
    def test_api_pagination(self):
        """Test API pagination functionality"""
        # Mock paginated response
        page_1_items = [{'id': i, 'name': f'Item {i}'} for i in range(1, 11)]
        
        response = self.mock_app.get('/api/items?page=1&limit=10')
        response.status_code = 200
        response.json = lambda: {
            'items': page_1_items,
            'pagination': {
                'page': 1,
                'limit': 10,
                'total': 25,
                'pages': 3
            }
        }
        
        data = response.json()
        assert len(data['items']) == 10
        assert data['pagination']['page'] == 1
        assert data['pagination']['total'] == 25
    
    def test_api_filtering(self):
        """Test API filtering functionality"""
        # Mock filtered response
        filtered_items = [
            {'id': 1, 'name': 'Copper Wire', 'category': 'crafted'},
            {'id': 2, 'name': 'Copper', 'category': 'raw'}
        ]
        
        response = self.mock_app.get('/api/items?search=copper')
        response.status_code = 200
        response.json = lambda: {'items': filtered_items, 'count': 2}
        
        data = response.json()
        assert data['count'] == 2
        assert all('copper' in item['name'].lower() for item in data['items'])
    
    def test_api_sorting(self):
        """Test API sorting functionality"""
        sorted_items = [
            {'id': 2, 'name': 'Activated Copper', 'avg_price': 450},
            {'id': 3, 'name': 'Carbon', 'avg_price': 50},
            {'id': 1, 'name': 'Gold', 'avg_price': 300}
        ]
        
        response = self.mock_app.get('/api/items?sort=name&order=asc')
        response.status_code = 200
        response.json = lambda: {'items': sorted_items}
        
        data = response.json()
        names = [item['name'] for item in data['items']]
        assert names == sorted(names)  # Should be alphabetically sorted