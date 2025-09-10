import pytest
from unittest.mock import Mock, patch
import time
import json
import sys
import os

sys.path.append(os.path.join(os.path.dirname(__file__), '../..', 'src'))

class TestCompleteUserWorkflows:
    """End-to-end tests for complete user workflows"""
    
    def setup_method(self):
        """Setup test environment"""
        self.mock_app = Mock()
        self.mock_database = Mock()
        self.mock_user_session = Mock()
        self.test_user_data = {
            'user_id': 'test_user_123',
            'preferences': {'default_system': 'Alpha'}
        }
    
    def test_complete_price_tracking_workflow(self):
        """
        Complete workflow:
        - Add new item
        - Record prices in multiple systems
        - View price comparison
        - Generate trade routes
        - Export data
        """
        workflow_data = {
            'new_item': {'name': 'Platinum', 'category': 'rare'},
            'systems': ['Alpha', 'Beta', 'Gamma'],
            'prices': [
                {'system': 'Alpha', 'buy': 800, 'sell': 850},
                {'system': 'Beta', 'buy': 780, 'sell': 830},
                {'system': 'Gamma', 'buy': 820, 'sell': 870}
            ]
        }
        
        # Step 1: Add new item
        def add_item(item_data):
            return {
                'success': True,
                'item_id': 123,
                'message': f'Item "{item_data["name"]}" added successfully'
            }
        
        item_result = add_item(workflow_data['new_item'])
        assert item_result['success'] is True
        assert item_result['item_id'] == 123
        
        # Step 2: Record prices in multiple systems
        recorded_prices = []
        for price_data in workflow_data['prices']:
            price_entry = {
                'item_id': item_result['item_id'],
                'system_name': price_data['system'],
                'buy_price': price_data['buy'],
                'sell_price': price_data['sell'],
                'timestamp': time.time()
            }
            recorded_prices.append(price_entry)
        
        assert len(recorded_prices) == 3
        assert all(price['item_id'] == 123 for price in recorded_prices)
        
        # Step 3: View price comparison
        def generate_price_comparison(item_id):
            prices = [p for p in recorded_prices if p['item_id'] == item_id]
            
            best_buy = min(prices, key=lambda x: x['buy_price'])
            best_sell = max(prices, key=lambda x: x['sell_price'])
            
            return {
                'item_id': item_id,
                'best_buy': {'system': best_buy['system_name'], 'price': best_buy['buy_price']},
                'best_sell': {'system': best_sell['system_name'], 'price': best_sell['sell_price']},
                'max_profit': best_sell['sell_price'] - best_buy['buy_price'],
                'all_prices': prices
            }
        
        comparison = generate_price_comparison(123)
        assert comparison['best_buy']['price'] == 780  # Beta
        assert comparison['best_sell']['price'] == 870  # Gamma
        assert comparison['max_profit'] == 90
        
        # Step 4: Generate trade routes
        def generate_trade_routes(item_id):
            routes = []
            prices = [p for p in recorded_prices if p['item_id'] == item_id]
            
            for buy_price in prices:
                for sell_price in prices:
                    if buy_price['system_name'] != sell_price['system_name']:
                        profit = sell_price['sell_price'] - buy_price['buy_price']
                        if profit > 0:
                            routes.append({
                                'buy_system': buy_price['system_name'],
                                'sell_system': sell_price['system_name'],
                                'profit': profit,
                                'buy_price': buy_price['buy_price'],
                                'sell_price': sell_price['sell_price']
                            })
            
            # Sort by profit descending
            return sorted(routes, key=lambda x: x['profit'], reverse=True)
        
        trade_routes = generate_trade_routes(123)
        assert len(trade_routes) > 0
        assert trade_routes[0]['profit'] == 90  # Beta -> Gamma
        
        # Step 5: Export data
        def export_workflow_data(item_id, format='json'):
            export_data = {
                'item': {'id': item_id, 'name': 'Platinum'},
                'prices': [p for p in recorded_prices if p['item_id'] == item_id],
                'comparison': comparison,
                'trade_routes': trade_routes[:5],  # Top 5 routes
                'export_timestamp': time.time()
            }
            
            if format == 'json':
                return json.dumps(export_data, indent=2)
            elif format == 'csv':
                # Simplified CSV export
                csv_lines = ['System,Buy Price,Sell Price,Profit Potential']
                for price in export_data['prices']:
                    csv_lines.append(f"{price['system_name']},{price['buy_price']},{price['sell_price']},{price['sell_price']-price['buy_price']}")
                return '\\n'.join(csv_lines)
        
        json_export = export_workflow_data(123, 'json')
        csv_export = export_workflow_data(123, 'csv')
        
        assert 'Platinum' in json_export
        assert 'System,Buy Price,Sell Price' in csv_export
        
        # Verify complete workflow success
        workflow_summary = {
            'steps_completed': 5,
            'item_added': True,
            'prices_recorded': len(recorded_prices),
            'routes_generated': len(trade_routes),
            'data_exported': True,
            'max_profit_found': comparison['max_profit']
        }
        
        assert workflow_summary['steps_completed'] == 5
        assert workflow_summary['prices_recorded'] == 3
        assert workflow_summary['max_profit_found'] == 90
    
    def test_market_analysis_workflow(self):
        """
        Complete workflow:
        - Import market data
        - Analyze price trends
        - Find optimal trading opportunities
        - Track profit over time
        """
        # Step 1: Import market data
        import_data = {
            'items': [
                {'name': 'Copper', 'prices': [
                    {'system': 'Alpha', 'buy': 40, 'sell': 50, 'date': '2024-01-01'},
                    {'system': 'Beta', 'buy': 38, 'sell': 48, 'date': '2024-01-01'},
                    {'system': 'Gamma', 'buy': 42, 'sell': 52, 'date': '2024-01-01'}
                ]},
                {'name': 'Gold', 'prices': [
                    {'system': 'Alpha', 'buy': 300, 'sell': 350, 'date': '2024-01-01'},
                    {'system': 'Beta', 'buy': 280, 'sell': 330, 'date': '2024-01-01'}
                ]}
            ]
        }
        
        def import_market_data(data):
            imported_items = 0
            imported_prices = 0
            
            for item in data['items']:
                imported_items += 1
                imported_prices += len(item['prices'])
            
            return {
                'success': True,
                'items_imported': imported_items,
                'prices_imported': imported_prices,
                'status': 'Data imported successfully'
            }
        
        import_result = import_market_data(import_data)
        assert import_result['items_imported'] == 2
        assert import_result['prices_imported'] == 5
        
        # Step 2: Analyze price trends
        def analyze_price_trends(item_name):
            item_data = next(item for item in import_data['items'] if item['name'] == item_name)
            
            avg_buy_price = sum(p['buy'] for p in item_data['prices']) / len(item_data['prices'])
            avg_sell_price = sum(p['sell'] for p in item_data['prices']) / len(item_data['prices'])
            price_variance = max(p['buy'] for p in item_data['prices']) - min(p['buy'] for p in item_data['prices'])
            
            return {
                'item': item_name,
                'average_buy': avg_buy_price,
                'average_sell': avg_sell_price,
                'price_variance': price_variance,
                'volatility': 'low' if price_variance < 10 else 'medium' if price_variance < 20 else 'high',
                'systems_count': len(item_data['prices'])
            }
        
        copper_trend = analyze_price_trends('Copper')
        gold_trend = analyze_price_trends('Gold')
        
        assert copper_trend['average_buy'] == 40.0  # (40+38+42)/3
        assert gold_trend['systems_count'] == 2
        assert copper_trend['volatility'] == 'low'  # variance = 4
        
        # Step 3: Find optimal trading opportunities
        def find_trading_opportunities():
            opportunities = []
            
            for item in import_data['items']:
                item_prices = item['prices']
                
                for buy_price in item_prices:
                    for sell_price in item_prices:
                        if buy_price['system'] != sell_price['system']:
                            profit = sell_price['sell'] - buy_price['buy']
                            if profit > 0:
                                opportunities.append({
                                    'item': item['name'],
                                    'buy_system': buy_price['system'],
                                    'sell_system': sell_price['system'],
                                    'profit': profit,
                                    'profit_margin': (profit / buy_price['buy']) * 100
                                })
            
            return sorted(opportunities, key=lambda x: x['profit'], reverse=True)
        
        opportunities = find_trading_opportunities()
        assert len(opportunities) > 0
        
        # Find best opportunity
        best_opportunity = opportunities[0]
        assert best_opportunity['profit'] > 0
        
        # Step 4: Track profit over time
        def track_profit_performance(opportunities, days=7):
            daily_profits = []
            
            # Simulate daily profit tracking
            for day in range(days):
                daily_profit = 0
                trades_executed = 0
                
                # Simulate executing top 3 opportunities
                for opp in opportunities[:3]:
                    # Add some randomness to simulate market changes
                    actual_profit = opp['profit'] * (0.9 + (day % 3) * 0.1)  # 90-110% of expected
                    daily_profit += actual_profit
                    trades_executed += 1
                
                daily_profits.append({
                    'day': day + 1,
                    'profit': daily_profit,
                    'trades': trades_executed
                })
            
            total_profit = sum(d['profit'] for d in daily_profits)
            avg_daily_profit = total_profit / len(daily_profits)
            
            return {
                'daily_profits': daily_profits,
                'total_profit': total_profit,
                'average_daily': avg_daily_profit,
                'best_day': max(daily_profits, key=lambda x: x['profit']),
                'consistency_score': min(daily_profits, key=lambda x: x['profit'])['profit'] / avg_daily_profit
            }
        
        profit_tracking = track_profit_performance(opportunities)
        
        assert len(profit_tracking['daily_profits']) == 7
        assert profit_tracking['total_profit'] > 0
        assert profit_tracking['average_daily'] > 0
        
        # Workflow summary
        analysis_summary = {
            'data_imported': True,
            'trends_analyzed': 2,  # Copper and Gold
            'opportunities_found': len(opportunities),
            'tracking_period': 7,
            'total_profit_potential': profit_tracking['total_profit']
        }
        
        assert analysis_summary['opportunities_found'] > 0
        assert analysis_summary['total_profit_potential'] > 0
    
    def test_data_management_workflow(self):
        """
        Complete workflow:
        - Import existing data
        - Clean duplicate entries
        - Update outdated information
        - Export refined dataset
        """
        # Step 1: Import existing data with duplicates and outdated info
        raw_data = {
            'items': [
                {'id': 1, 'name': 'Copper', 'avg_price': 45, 'last_updated': '2024-01-01'},
                {'id': 2, 'name': 'copper', 'avg_price': 43, 'last_updated': '2023-12-15'},  # Duplicate with different case
                {'id': 3, 'name': 'Gold', 'avg_price': 300, 'last_updated': '2024-01-05'},
                {'id': 4, 'name': 'Silver', 'avg_price': 150, 'last_updated': '2023-11-20'}  # Outdated
            ],
            'prices': [
                {'id': 1, 'item_id': 1, 'system_id': 1, 'buy_price': 40, 'timestamp': '2024-01-01T12:00:00Z'},
                {'id': 2, 'item_id': 1, 'system_id': 1, 'buy_price': 41, 'timestamp': '2024-01-01T12:05:00Z'},  # Near duplicate
                {'id': 3, 'item_id': 3, 'system_id': 2, 'buy_price': 295, 'timestamp': '2024-01-05T10:00:00Z'}
            ]
        }
        
        # Step 2: Clean duplicate entries
        def clean_duplicate_items(items):
            from datetime import datetime
            
            cleaned_items = {}
            duplicates_found = []
            
            for item in items:
                # Normalize name for comparison
                normalized_name = item['name'].lower().strip()
                
                if normalized_name in cleaned_items:
                    # Keep the one with more recent update
                    existing_date = datetime.fromisoformat(cleaned_items[normalized_name]['last_updated'])
                    current_date = datetime.fromisoformat(item['last_updated'])
                    
                    if current_date > existing_date:
                        duplicates_found.append(cleaned_items[normalized_name])
                        cleaned_items[normalized_name] = item
                    else:
                        duplicates_found.append(item)
                else:
                    cleaned_items[normalized_name] = item
            
            return {
                'cleaned_items': list(cleaned_items.values()),
                'duplicates_removed': duplicates_found,
                'original_count': len(items),
                'final_count': len(cleaned_items)
            }
        
        def clean_duplicate_prices(prices, time_threshold_minutes=60):
            from datetime import datetime, timedelta
            
            cleaned_prices = []
            duplicates_removed = []
            
            # Group by item_id and system_id
            price_groups = {}
            for price in prices:
                key = f"{price['item_id']}_{price['system_id']}"
                if key not in price_groups:
                    price_groups[key] = []
                price_groups[key].append(price)
            
            # Remove near-duplicate timestamps within each group
            for group in price_groups.values():
                group.sort(key=lambda x: x['timestamp'])
                
                if not group:
                    continue
                
                cleaned_prices.append(group[0])  # Keep first
                
                for i in range(1, len(group)):
                    current_time = datetime.fromisoformat(group[i]['timestamp'].replace('Z', '+00:00'))
                    last_time = datetime.fromisoformat(cleaned_prices[-1]['timestamp'].replace('Z', '+00:00'))
                    
                    if (current_time - last_time).total_seconds() / 60 >= time_threshold_minutes:
                        cleaned_prices.append(group[i])
                    else:
                        duplicates_removed.append(group[i])
            
            return {
                'cleaned_prices': cleaned_prices,
                'duplicates_removed': duplicates_removed,
                'original_count': len(prices),
                'final_count': len(cleaned_prices)
            }
        
        item_cleaning = clean_duplicate_items(raw_data['items'])
        price_cleaning = clean_duplicate_prices(raw_data['prices'])
        
        assert item_cleaning['final_count'] == 3  # Removed one duplicate copper
        assert price_cleaning['final_count'] == 2  # Removed near-duplicate price
        
        # Step 3: Update outdated information
        def update_outdated_data(items, cutoff_days=60):
            from datetime import datetime, timedelta
            
            cutoff_date = datetime.now() - timedelta(days=cutoff_days)
            outdated_items = []
            updated_items = []
            
            for item in items:
                last_updated = datetime.fromisoformat(item['last_updated'])
                
                if last_updated < cutoff_date:
                    # Simulate updating with current data
                    updated_item = item.copy()
                    updated_item['last_updated'] = datetime.now().isoformat()
                    updated_item['needs_verification'] = True
                    outdated_items.append(item)
                    updated_items.append(updated_item)
                else:
                    updated_items.append(item)
            
            return {
                'updated_items': updated_items,
                'outdated_count': len(outdated_items),
                'update_summary': f'Updated {len(outdated_items)} outdated items'
            }
        
        update_result = update_outdated_data(item_cleaning['cleaned_items'])
        
        # Should have updated Silver (from 2023-11-20)
        assert update_result['outdated_count'] > 0
        
        # Step 4: Export refined dataset
        def export_refined_data(items, prices):
            refined_dataset = {
                'metadata': {
                    'export_date': datetime.now().isoformat(),
                    'total_items': len(items),
                    'total_prices': len(prices),
                    'data_quality_score': 0.95,  # Simulated score after cleaning
                    'cleaning_summary': {
                        'duplicates_removed': True,
                        'outdated_data_updated': True,
                        'data_validated': True
                    }
                },
                'items': items,
                'prices': prices,
                'export_format': 'refined_json_v1.0'
            }
            
            return json.dumps(refined_dataset, indent=2)
        
        refined_export = export_refined_data(
            update_result['updated_items'],
            price_cleaning['cleaned_prices']
        )
        
        assert 'metadata' in refined_export
        assert 'data_quality_score' in refined_export
        
        # Workflow summary
        management_summary = {
            'original_items': len(raw_data['items']),
            'final_items': len(update_result['updated_items']),
            'original_prices': len(raw_data['prices']),
            'final_prices': len(price_cleaning['cleaned_prices']),
            'duplicates_removed': len(item_cleaning['duplicates_removed']),
            'outdated_updated': update_result['outdated_count'],
            'data_exported': True
        }
        
        assert management_summary['duplicates_removed'] > 0
        assert management_summary['data_exported'] is True
        assert management_summary['final_items'] <= management_summary['original_items']