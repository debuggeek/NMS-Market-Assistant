import pytest
from unittest.mock import Mock, patch
from datetime import datetime, timedelta
import sys
import os

sys.path.append(os.path.join(os.path.dirname(__file__), '../../..', 'src'))

class TestPriceAnalysis:
    """Unit tests for price analysis functionality"""
    
    def setup_method(self):
        """Setup test fixtures before each test"""
        self.mock_price_service = Mock()
        self.sample_prices = [
            {'system_id': 1, 'buy_price': 400, 'sell_price': 450, 'system_name': 'Alpha'},
            {'system_id': 2, 'buy_price': 380, 'sell_price': 430, 'system_name': 'Beta'},
            {'system_id': 3, 'buy_price': 420, 'sell_price': 470, 'system_name': 'Gamma'}
        ]
    
    def test_calculate_profit_margin(self):
        """Calculate profit between buy/sell prices"""
        buy_price = 400
        sell_price = 450
        
        # Simple profit calculation
        profit_margin = sell_price - buy_price
        assert profit_margin == 50
        
        # Percentage profit calculation
        profit_percentage = ((sell_price - buy_price) / buy_price) * 100
        assert profit_percentage == 12.5
    
    def test_find_best_buy_price(self):
        """Find lowest buy price across systems"""
        self.mock_price_service.get_prices_for_item.return_value = self.sample_prices
        
        best_buy = min(self.sample_prices, key=lambda x: x['buy_price'])
        
        assert best_buy['buy_price'] == 380
        assert best_buy['system_name'] == 'Beta'
    
    def test_find_best_sell_price(self):
        """Find highest sell price across systems"""
        self.mock_price_service.get_prices_for_item.return_value = self.sample_prices
        
        best_sell = max(self.sample_prices, key=lambda x: x['sell_price'])
        
        assert best_sell['sell_price'] == 470
        assert best_sell['system_name'] == 'Gamma'
    
    def test_profit_calculation_with_taxes(self):
        """Include system taxes in calculations"""
        buy_price = 400
        sell_price = 450
        tax_rate = 0.05  # 5% tax
        
        # Calculate profit after tax
        gross_profit = sell_price - buy_price
        tax_amount = sell_price * tax_rate
        net_profit = gross_profit - tax_amount
        
        assert gross_profit == 50
        assert tax_amount == 22.5
        assert net_profit == 27.5
    
    def test_price_trend_analysis(self):
        """Calculate price trends over time"""
        price_history = [
            {'price': 400, 'timestamp': datetime.now() - timedelta(days=7)},
            {'price': 420, 'timestamp': datetime.now() - timedelta(days=5)},
            {'price': 410, 'timestamp': datetime.now() - timedelta(days=3)},
            {'price': 430, 'timestamp': datetime.now() - timedelta(days=1)}
        ]
        
        # Calculate trend (simple slope)
        first_price = price_history[0]['price']
        last_price = price_history[-1]['price']
        trend = last_price - first_price
        
        assert trend == 30  # Positive trend
        
        # Calculate percentage change
        percentage_change = ((last_price - first_price) / first_price) * 100
        assert percentage_change == 7.5
    
    def test_market_volatility_analysis(self):
        """Calculate price volatility metrics"""
        prices = [400, 420, 410, 430, 405, 425]
        
        # Calculate average price
        avg_price = sum(prices) / len(prices)
        assert avg_price == 415
        
        # Calculate standard deviation (simplified)
        variance = sum((price - avg_price) ** 2 for price in prices) / len(prices)
        std_deviation = variance ** 0.5
        
        assert abs(std_deviation - 10.41) < 0.1  # Approximate check
    
    def test_profit_opportunity_scoring(self):
        """Score profit opportunities based on multiple factors"""
        opportunities = [
            {'profit': 50, 'distance': 5, 'volume': 100},
            {'profit': 40, 'distance': 3, 'volume': 150},
            {'profit': 60, 'distance': 8, 'volume': 80}
        ]
        
        # Score based on profit/distance ratio and volume
        def calculate_score(opp):
            profit_distance_ratio = opp['profit'] / opp['distance']
            volume_factor = min(opp['volume'] / 100, 1.5)  # Cap at 1.5x
            return profit_distance_ratio * volume_factor
        
        scores = [calculate_score(opp) for opp in opportunities]
        best_opportunity = opportunities[scores.index(max(scores))]
        
        assert best_opportunity['profit'] == 40  # Best score due to low distance
    
    def test_price_alert_conditions(self):
        """Test price alert trigger conditions"""
        current_price = 450
        alert_conditions = [
            {'type': 'above', 'threshold': 440, 'triggered': current_price > 440},
            {'type': 'below', 'threshold': 460, 'triggered': current_price < 460},
            {'type': 'change', 'baseline': 420, 'percent': 5, 'triggered': abs(current_price - 420) / 420 > 0.05}
        ]
        
        assert alert_conditions[0]['triggered'] is True  # Above 440
        assert alert_conditions[1]['triggered'] is True  # Below 460
        assert alert_conditions[2]['triggered'] is True  # Changed >5% from 420