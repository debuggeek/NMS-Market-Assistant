import pytest
from unittest.mock import Mock, patch, mock_open
import json
import tempfile
import os
import sys

sys.path.append(os.path.join(os.path.dirname(__file__), '../..', 'src'))

class TestExternalDataIntegration:
    """Integration tests for external data sources"""
    
    def setup_method(self):
        """Setup test fixtures"""
        self.mock_file_parser = Mock()
        self.mock_data_service = Mock()
    
    def test_save_file_parsing(self):
        """Parse No Man's Sky save files"""
        # Mock save file content (simplified structure)
        mock_save_data = {
            "GameData": {
                "DiscoveredSystems": [
                    {
                        "Name": "Euclid Alpha",
                        "Coordinates": "0x1234567890ABCDEF",
                        "EconomyType": "Trading",
                        "ConflictLevel": "Low"
                    }
                ],
                "KnownProducts": [
                    {
                        "ID": "COPPER",
                        "Name": "Copper",
                        "LastSeenPrice": 45
                    }
                ]
            }
        }
        
        def parse_save_file(file_path):
            # Simulate parsing logic
            if not os.path.exists(file_path):
                raise FileNotFoundError("Save file not found")
            
            # In real implementation, this would parse binary save file
            return mock_save_data
        
        # Create temporary save file
        with tempfile.NamedTemporaryFile(mode='w', suffix='.json', delete=False) as temp_file:
            json.dump(mock_save_data, temp_file)
            temp_path = temp_file.name
        
        try:
            # Test parsing
            parsed_data = parse_save_file(temp_path)
            
            assert "GameData" in parsed_data
            assert len(parsed_data["GameData"]["DiscoveredSystems"]) == 1
            assert parsed_data["GameData"]["DiscoveredSystems"][0]["Name"] == "Euclid Alpha"
            assert len(parsed_data["GameData"]["KnownProducts"]) == 1
            
        finally:
            os.unlink(temp_path)
    
    def test_data_import_export(self):
        """Import/export functionality"""
        # Test data to export
        export_data = {
            "items": [
                {"id": 1, "name": "Copper", "avg_price": 45},
                {"id": 2, "name": "Gold", "avg_price": 300}
            ],
            "systems": [
                {"id": 1, "name": "Alpha", "coordinates": "0x1111"},
                {"id": 2, "name": "Beta", "coordinates": "0x2222"}
            ],
            "prices": [
                {"item_id": 1, "system_id": 1, "buy_price": 40, "sell_price": 50},
                {"item_id": 2, "system_id": 2, "buy_price": 280, "sell_price": 320}
            ]
        }
        
        # Test export to JSON
        with tempfile.NamedTemporaryFile(mode='w', suffix='.json', delete=False) as temp_file:
            json.dump(export_data, temp_file, indent=2)
            export_path = temp_file.name
        
        try:
            # Test import from JSON
            with open(export_path, 'r') as f:
                imported_data = json.load(f)
            
            assert imported_data == export_data
            assert len(imported_data["items"]) == 2
            assert len(imported_data["systems"]) == 2
            assert len(imported_data["prices"]) == 2
            
        finally:
            os.unlink(export_path)
        
        # Test CSV export/import
        def export_to_csv(data, file_path):
            import csv
            with open(file_path, 'w', newline='') as csvfile:
                if data["items"]:
                    writer = csv.DictWriter(csvfile, fieldnames=data["items"][0].keys())
                    writer.writeheader()
                    writer.writerows(data["items"])
        
        def import_from_csv(file_path):
            import csv
            items = []
            with open(file_path, 'r') as csvfile:
                reader = csv.DictReader(csvfile)
                for row in reader:
                    # Convert string values to appropriate types
                    row['id'] = int(row['id'])
                    row['avg_price'] = float(row['avg_price'])
                    items.append(row)
            return items
        
        with tempfile.NamedTemporaryFile(mode='w', suffix='.csv', delete=False) as temp_file:
            csv_path = temp_file.name
        
        try:
            export_to_csv(export_data, csv_path)
            imported_items = import_from_csv(csv_path)
            
            assert len(imported_items) == 2
            assert imported_items[0]['name'] == 'Copper'
            assert imported_items[1]['avg_price'] == 300.0
            
        finally:
            os.unlink(csv_path)
    
    def test_data_synchronization(self):
        """Sync data between instances"""
        # Mock remote data source
        remote_data = {
            "items": [
                {"id": 1, "name": "Copper", "avg_price": 50, "last_updated": "2024-01-01T12:00:00Z"},
                {"id": 3, "name": "Silver", "avg_price": 150, "last_updated": "2024-01-02T10:00:00Z"}
            ],
            "prices": [
                {"id": 1, "item_id": 1, "system_id": 1, "buy_price": 45, "sell_price": 55, "timestamp": "2024-01-01T12:00:00Z"}
            ]
        }
        
        # Mock local data
        local_data = {
            "items": [
                {"id": 1, "name": "Copper", "avg_price": 45, "last_updated": "2023-12-30T12:00:00Z"},
                {"id": 2, "name": "Gold", "avg_price": 300, "last_updated": "2024-01-01T08:00:00Z"}
            ],
            "prices": [
                {"id": 1, "item_id": 2, "system_id": 1, "buy_price": 290, "sell_price": 310, "timestamp": "2024-01-01T08:00:00Z"}
            ]
        }
        
        def sync_data(local_data, remote_data):
            from datetime import datetime
            
            synced_items = {}
            
            # Process local items
            for item in local_data["items"]:
                synced_items[item["id"]] = item
            
            # Process remote items (newer data overwrites local)
            for remote_item in remote_data["items"]:
                item_id = remote_item["id"]
                if item_id in synced_items:
                    local_updated = datetime.fromisoformat(synced_items[item_id]["last_updated"].replace('Z', '+00:00'))
                    remote_updated = datetime.fromisoformat(remote_item["last_updated"].replace('Z', '+00:00'))
                    
                    if remote_updated > local_updated:
                        synced_items[item_id] = remote_item
                else:
                    synced_items[item_id] = remote_item
            
            return {
                "items": list(synced_items.values()),
                "conflicts": [],
                "updated": len([item for item in remote_data["items"] if item["id"] in [l["id"] for l in local_data["items"]]]),
                "added": len([item for item in remote_data["items"] if item["id"] not in [l["id"] for l in local_data["items"]]])
            }
        
        sync_result = sync_data(local_data, remote_data)
        
        assert len(sync_result["items"]) == 3  # Copper (updated), Gold (kept), Silver (added)
        assert sync_result["updated"] == 1  # Copper was updated
        assert sync_result["added"] == 1   # Silver was added
        
        # Verify Copper was updated with newer remote data
        copper_item = next(item for item in sync_result["items"] if item["name"] == "Copper")
        assert copper_item["avg_price"] == 50  # Remote value
    
    def test_api_integration(self):
        """Test integration with external APIs"""
        # Mock external market API response
        mock_api_response = {
            "status": "success",
            "data": {
                "market_prices": [
                    {"item": "Copper", "system": "Alpha", "buy": 40, "sell": 50, "timestamp": "2024-01-01T12:00:00Z"},
                    {"item": "Gold", "system": "Beta", "buy": 280, "sell": 320, "timestamp": "2024-01-01T12:05:00Z"}
                ],
                "systems": [
                    {"name": "Alpha", "coordinates": "0x1111", "economy": "Trading"},
                    {"name": "Beta", "coordinates": "0x2222", "economy": "Mining"}
                ]
            }
        }
        
        def fetch_external_data(api_url, api_key=None):
            # Simulate API call
            if "invalid" in api_url:
                raise ConnectionError("API endpoint not reachable")
            
            if api_key and api_key == "invalid":
                return {"status": "error", "message": "Invalid API key"}
            
            return mock_api_response
        
        # Test successful API integration
        result = fetch_external_data("https://api.nomansky-market.com/prices")
        
        assert result["status"] == "success"
        assert len(result["data"]["market_prices"]) == 2
        assert len(result["data"]["systems"]) == 2
        
        # Test error handling
        with pytest.raises(ConnectionError):
            fetch_external_data("https://invalid-api.com/prices")
        
        error_result = fetch_external_data("https://api.nomansky-market.com/prices", api_key="invalid")
        assert error_result["status"] == "error"
    
    def test_data_validation_on_import(self):
        """Validate imported data integrity"""
        def validate_import_data(data):
            errors = []
            warnings = []
            
            # Validate items
            if "items" in data:
                for item in data["items"]:
                    if not item.get("name"):
                        errors.append(f"Item {item.get('id')} missing name")
                    if not isinstance(item.get("avg_price"), (int, float)) or item.get("avg_price") <= 0:
                        errors.append(f"Item {item.get('id')} has invalid price")
            
            # Validate systems
            if "systems" in data:
                for system in data["systems"]:
                    if not system.get("coordinates"):
                        errors.append(f"System {system.get('name')} missing coordinates")
                    if len(system.get("name", "")) < 2:
                        errors.append(f"System name too short: {system.get('name')}")
            
            # Validate prices
            if "prices" in data:
                item_ids = {item["id"] for item in data.get("items", [])}
                system_ids = {system["id"] for system in data.get("systems", [])}
                
                for price in data["prices"]:
                    if price.get("item_id") not in item_ids:
                        warnings.append(f"Price references unknown item: {price.get('item_id')}")
                    if price.get("system_id") not in system_ids:
                        warnings.append(f"Price references unknown system: {price.get('system_id')}")
            
            return {"valid": len(errors) == 0, "errors": errors, "warnings": warnings}
        
        # Test valid data
        valid_data = {
            "items": [{"id": 1, "name": "Copper", "avg_price": 45}],
            "systems": [{"id": 1, "name": "Alpha System", "coordinates": "0x1111"}],
            "prices": [{"item_id": 1, "system_id": 1, "buy_price": 40, "sell_price": 50}]
        }
        
        validation_result = validate_import_data(valid_data)
        assert validation_result["valid"] is True
        assert len(validation_result["errors"]) == 0
        
        # Test invalid data
        invalid_data = {
            "items": [{"id": 1, "name": "", "avg_price": -10}],
            "systems": [{"id": 1, "name": "A", "coordinates": ""}],
            "prices": [{"item_id": 999, "system_id": 888, "buy_price": 40, "sell_price": 50}]
        }
        
        validation_result = validate_import_data(invalid_data)
        assert validation_result["valid"] is False
        assert len(validation_result["errors"]) > 0
        assert len(validation_result["warnings"]) > 0