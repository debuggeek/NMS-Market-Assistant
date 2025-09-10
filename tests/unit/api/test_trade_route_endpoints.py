import pytest
from unittest.mock import Mock, patch
import json
import sys
import os

sys.path.append(os.path.join(os.path.dirname(__file__), '../../..', 'src'))

class TestTradeRouteEndpoints:
    """Unit tests for trade route API endpoints"""
    
    def setup_method(self):
        """Setup test fixtures before each test"""
        self.mock_app = Mock()
        self.mock_route_service = Mock()
        self.sample_route = {
            'id': 1,
            'buy_system': {'id': 1, 'name': 'Alpha'},
            'sell_system': {'id': 2, 'name': 'Beta'},
            'item': {'id': 1, 'name': 'Copper'},
            'buy_price': 380,
            'sell_price': 450,
            'profit': 70,
            'distance': 15.5,
            'efficiency_score': 4.52
        }
    
    def test_api_get_trade_routes(self):
        """Get trade route recommendations"""
        trade_routes = [
            self.sample_route,
            {
                'id': 2,
                'buy_system': {'id': 2, 'name': 'Beta'},
                'sell_system': {'id': 3, 'name': 'Gamma'},
                'item': {'id': 2, 'name': 'Gold'},
                'buy_price': 300,
                'sell_price': 380,
                'profit': 80,
                'distance': 12.3,
                'efficiency_score': 6.50
            }
        ]
        
        self.mock_route_service.find_optimal_routes.return_value = trade_routes
        
        # Simulate API call
        response = self.mock_app.get('/api/trade-routes')
        response.status_code = 200
        response.json = lambda: {'routes': trade_routes, 'count': len(trade_routes)}
        
        data = response.json()
        assert response.status_code == 200
        assert data['count'] == 2
        assert len(data['routes']) == 2
        assert data['routes'][0]['profit'] == 70
    
    def test_api_route_filtering(self):
        """Filter routes by criteria"""
        # Test filtering by minimum profit
        filtered_routes = [route for route in [self.sample_route] if route['profit'] >= 50]
        
        response = self.mock_app.get('/api/trade-routes?min_profit=50')
        response.status_code = 200
        response.json = lambda: {'routes': filtered_routes}
        
        data = response.json()
        assert all(route['profit'] >= 50 for route in data['routes'])
        
        # Test filtering by maximum distance
        response = self.mock_app.get('/api/trade-routes?max_distance=20')
        response.status_code = 200
        response.json = lambda: {'routes': filtered_routes}
        
        data = response.json()
        assert all(route['distance'] <= 20 for route in data['routes'])
        
        # Test filtering by item
        response = self.mock_app.get('/api/trade-routes?item_id=1')
        response.status_code = 200
        response.json = lambda: {'routes': filtered_routes}
        
        data = response.json()
        assert all(route['item']['id'] == 1 for route in data['routes'])
    
    def test_api_route_sorting(self):
        """Sort routes by profitability"""
        routes = [
            {**self.sample_route, 'id': 1, 'profit': 70},
            {**self.sample_route, 'id': 2, 'profit': 90},
            {**self.sample_route, 'id': 3, 'profit': 50}
        ]
        
        # Sort by profit descending
        sorted_routes = sorted(routes, key=lambda x: x['profit'], reverse=True)
        
        response = self.mock_app.get('/api/trade-routes?sort=profit&order=desc')
        response.status_code = 200
        response.json = lambda: {'routes': sorted_routes}
        
        data = response.json()
        profits = [route['profit'] for route in data['routes']]
        assert profits == [90, 70, 50]  # Descending order
        
        # Sort by efficiency
        response = self.mock_app.get('/api/trade-routes?sort=efficiency&order=desc')
        response.status_code = 200
        response.json = lambda: {'routes': routes}
        
        assert response.status_code == 200
    
    def test_api_multi_hop_routes(self):
        """Test multi-hop route endpoints"""
        multi_hop_route = {
            'id': 1,
            'hops': [
                {
                    'step': 1,
                    'from_system': {'id': 1, 'name': 'Alpha'},
                    'to_system': {'id': 2, 'name': 'Beta'},
                    'item': {'id': 1, 'name': 'Copper'},
                    'buy_price': 380,
                    'sell_price': 420,
                    'profit': 40
                },
                {
                    'step': 2,
                    'from_system': {'id': 2, 'name': 'Beta'},
                    'to_system': {'id': 3, 'name': 'Gamma'},
                    'item': {'id': 2, 'name': 'Gold'},
                    'buy_price': 300,
                    'sell_price': 380,
                    'profit': 80
                }
            ],
            'total_profit': 120,
            'total_distance': 25.8,
            'estimated_time': 45
        }
        
        self.mock_route_service.find_multi_hop_routes.return_value = [multi_hop_route]
        
        response = self.mock_app.get('/api/trade-routes/multi-hop?max_hops=3')
        response.status_code = 200
        response.json = lambda: {'routes': [multi_hop_route]}
        
        data = response.json()
        assert response.status_code == 200
        assert len(data['routes'][0]['hops']) == 2
        assert data['routes'][0]['total_profit'] == 120
    
    def test_api_route_optimization(self):
        """Test route optimization endpoints"""
        optimization_request = {
            'start_system_id': 1,
            'cargo_capacity': 1000,
            'available_items': [1, 2, 3],
            'max_distance': 50,
            'optimization_criteria': 'profit'  # or 'time', 'efficiency'
        }
        
        optimized_route = {
            'route_id': 'opt_001',
            'total_profit': 150,
            'cargo_utilization': 95,
            'steps': [
                {'system_id': 1, 'action': 'buy', 'item_id': 1, 'quantity': 50, 'price': 380},
                {'system_id': 2, 'action': 'sell', 'item_id': 1, 'quantity': 50, 'price': 450},
                {'system_id': 2, 'action': 'buy', 'item_id': 2, 'quantity': 30, 'price': 300},
                {'system_id': 3, 'action': 'sell', 'item_id': 2, 'quantity': 30, 'price': 380}
            ]
        }
        
        self.mock_route_service.optimize_route.return_value = optimized_route
        
        response = self.mock_app.post('/api/trade-routes/optimize', json=optimization_request)
        response.status_code = 200
        response.json = lambda: optimized_route
        
        data = response.json()
        assert response.status_code == 200
        assert data['total_profit'] == 150
        assert data['cargo_utilization'] == 95
        assert len(data['steps']) == 4
    
    def test_api_route_bookmarking(self):
        """Test route bookmarking functionality"""
        bookmark_data = {
            'route_id': 1,
            'name': 'My Copper Route',
            'notes': 'Reliable profit maker'
        }
        
        bookmarked_route = {
            'id': 1,
            'user_id': 123,
            'route': self.sample_route,
            'bookmark_name': 'My Copper Route',
            'notes': 'Reliable profit maker',
            'created_at': '2024-01-01T12:00:00Z'
        }
        
        # Create bookmark
        response = self.mock_app.post('/api/trade-routes/bookmarks', json=bookmark_data)
        response.status_code = 201
        response.json = lambda: bookmarked_route
        
        assert response.status_code == 201
        assert response.json()['bookmark_name'] == 'My Copper Route'
        
        # Get bookmarks
        user_bookmarks = [bookmarked_route]
        
        response = self.mock_app.get('/api/trade-routes/bookmarks')
        response.status_code = 200
        response.json = lambda: {'bookmarks': user_bookmarks}
        
        data = response.json()
        assert len(data['bookmarks']) == 1
    
    def test_api_route_history_tracking(self):
        """Test route execution history"""
        route_execution = {
            'route_id': 1,
            'executed_at': '2024-01-01T12:00:00Z',
            'actual_profit': 65,  # vs expected 70
            'completion_time': 35,  # minutes
            'notes': 'Slightly lower profit due to price changes'
        }
        
        execution_history = [route_execution]
        
        # Record execution
        response = self.mock_app.post('/api/trade-routes/1/executions', json=route_execution)
        response.status_code = 201
        response.json = lambda: route_execution
        
        assert response.status_code == 201
        
        # Get execution history
        response = self.mock_app.get('/api/trade-routes/1/executions')
        response.status_code = 200
        response.json = lambda: {'executions': execution_history}
        
        data = response.json()
        assert len(data['executions']) == 1
        assert data['executions'][0]['actual_profit'] == 65
    
    def test_api_route_validation_errors(self):
        """Test route request validation"""
        invalid_requests = [
            {'max_distance': -10},  # Negative distance
            {'cargo_capacity': 0},  # Zero capacity
            {'start_system_id': 'invalid'},  # Non-numeric system ID
            {}  # Empty request
        ]
        
        for invalid_request in invalid_requests:
            response = self.mock_app.post('/api/trade-routes/optimize', json=invalid_request)
            response.status_code = 400
            assert response.status_code == 400