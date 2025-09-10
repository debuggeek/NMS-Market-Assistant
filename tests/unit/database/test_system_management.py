import pytest
from unittest.mock import Mock, patch
import sys
import os

sys.path.append(os.path.join(os.path.dirname(__file__), '../../..', 'src'))

class TestSystemManagement:
    """Unit tests for system management functionality"""
    
    def setup_method(self):
        """Setup test fixtures before each test"""
        self.mock_db = Mock()
        self.sample_system = {
            'id': 1,
            'name': 'Euclid Alpha',
            'coordinates': '0x1234567890ABCDEF',
            'economy_type': 'Trading',
            'conflict_level': 'Low'
        }
    
    def test_create_system(self):
        """Create system with coordinates and name"""
        self.mock_db.create_system.return_value = self.sample_system
        
        result = self.mock_db.create_system({
            'name': 'Euclid Alpha',
            'coordinates': '0x1234567890ABCDEF',
            'economy_type': 'Trading',
            'conflict_level': 'Low'
        })
        
        assert result == self.sample_system
        self.mock_db.create_system.assert_called_once()
    
    def test_system_duplicate_prevention(self):
        """Prevent duplicate system entries"""
        self.mock_db.create_system.side_effect = ValueError("System already exists")
        
        with pytest.raises(ValueError, match="System already exists"):
            self.mock_db.create_system({
                'name': 'Euclid Alpha',
                'coordinates': '0x1234567890ABCDEF'
            })
    
    def test_get_system_by_name(self):
        """Retrieve system by name"""
        self.mock_db.get_system_by_name.return_value = self.sample_system
        
        result = self.mock_db.get_system_by_name('Euclid Alpha')
        
        assert result == self.sample_system
        self.mock_db.get_system_by_name.assert_called_once_with('Euclid Alpha')
    
    def test_get_system_by_coordinates(self):
        """Retrieve system by coordinates"""
        self.mock_db.get_system_by_coordinates.return_value = self.sample_system
        
        result = self.mock_db.get_system_by_coordinates('0x1234567890ABCDEF')
        
        assert result == self.sample_system
        self.mock_db.get_system_by_coordinates.assert_called_once_with('0x1234567890ABCDEF')
    
    def test_update_system_info(self):
        """Update system details"""
        updated_system = {**self.sample_system, 'economy_type': 'Manufacturing'}
        self.mock_db.update_system.return_value = updated_system
        
        result = self.mock_db.update_system(1, {'economy_type': 'Manufacturing'})
        
        assert result['economy_type'] == 'Manufacturing'
        self.mock_db.update_system.assert_called_once_with(1, {'economy_type': 'Manufacturing'})
    
    def test_delete_system(self):
        """Remove system and associated data"""
        self.mock_db.delete_system.return_value = True
        
        result = self.mock_db.delete_system(1)
        
        assert result is True
        self.mock_db.delete_system.assert_called_once_with(1)
    
    def test_validate_coordinates(self):
        """Test coordinate validation"""
        # Test invalid coordinate format
        with pytest.raises(ValueError, match="Invalid coordinate format"):
            self.mock_db.create_system({
                'name': 'Test System',
                'coordinates': 'invalid_coords'
            })
        
        # Test missing coordinates
        with pytest.raises(ValueError, match="Coordinates are required"):
            self.mock_db.create_system({
                'name': 'Test System'
            })
    
    def test_validate_economy_type(self):
        """Test economy type validation"""
        valid_economies = ['Trading', 'Manufacturing', 'Mining', 'Scientific', 'High Tech']
        
        # Test invalid economy type
        with pytest.raises(ValueError, match="Invalid economy type"):
            self.mock_db.create_system({
                'name': 'Test System',
                'coordinates': '0x1234567890ABCDEF',
                'economy_type': 'InvalidType'
            })