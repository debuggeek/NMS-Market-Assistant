#!/usr/bin/env python3
"""
Test runner script for No Man's Sky Market Assistant
Provides convenient commands for running different types of tests
"""

import sys
import os
import subprocess
import argparse
from pathlib import Path

# Add the project root to Python path
project_root = Path(__file__).parent.parent
sys.path.insert(0, str(project_root / 'src'))

def run_command(cmd, description):
    """Run a command and handle the results"""
    print(f"\n{'='*60}")
    print(f"Running: {description}")
    print(f"Command: {' '.join(cmd)}")
    print(f"{'='*60}")
    
    try:
        result = subprocess.run(cmd, check=True, capture_output=False)
        print(f"✅ {description} - PASSED")
        return True
    except subprocess.CalledProcessError as e:
        print(f"❌ {description} - FAILED (exit code: {e.returncode})")
        return False

def main():
    parser = argparse.ArgumentParser(description='Run tests for No Man\'s Sky Market Assistant')
    parser.add_argument('--unit', action='store_true', help='Run unit tests only')
    parser.add_argument('--integration', action='store_true', help='Run integration tests only') 
    parser.add_argument('--e2e', action='store_true', help='Run end-to-end tests only')
    parser.add_argument('--performance', action='store_true', help='Run performance tests')
    parser.add_argument('--slow', action='store_true', help='Include slow tests')
    parser.add_argument('--coverage', action='store_true', help='Generate coverage report')
    parser.add_argument('--html-report', action='store_true', help='Generate HTML coverage report')
    parser.add_argument('--verbose', '-v', action='store_true', help='Verbose output')
    parser.add_argument('--parallel', '-j', type=int, help='Run tests in parallel (specify number of workers)')
    parser.add_argument('--pattern', help='Run tests matching pattern')
    parser.add_argument('--failed', action='store_true', help='Re-run only failed tests')
    parser.add_argument('--setup-only', action='store_true', help='Only setup test environment, don\'t run tests')
    
    args = parser.parse_args()
    
    # Base pytest command
    base_cmd = ['python', '-m', 'pytest']
    
    # Change to tests directory
    os.chdir(Path(__file__).parent)
    
    # Setup test environment if needed
    if args.setup_only:
        print("Setting up test environment...")
        setup_cmd = ['python', '-c', 'import pytest; print("pytest installed")']
        run_command(setup_cmd, "Test environment setup")
        return
    
    # Build pytest command based on arguments
    test_commands = []
    
    if args.unit:
        cmd = base_cmd + ['-m', 'unit', 'unit/']
        test_commands.append((cmd, "Unit Tests"))
    
    if args.integration:
        cmd = base_cmd + ['-m', 'integration', 'integration/']
        test_commands.append((cmd, "Integration Tests"))
    
    if args.e2e:
        cmd = base_cmd + ['-m', 'e2e', 'e2e/']
        test_commands.append((cmd, "End-to-End Tests"))
    
    if args.performance:
        cmd = base_cmd + ['-m', 'performance', '--runslow']
        test_commands.append((cmd, "Performance Tests"))
    
    # If no specific test type selected, run all
    if not any([args.unit, args.integration, args.e2e, args.performance]):
        cmd = base_cmd.copy()
        
        # Add common options
        if args.verbose:
            cmd.append('-v')
        else:
            cmd.append('-q')
        
        if args.slow:
            cmd.append('--runslow')
        
        if args.coverage:
            cmd.extend(['--cov=src', '--cov-report=term-missing'])
        
        if args.html_report:
            cmd.extend(['--cov-report=html:coverage_html'])
        
        if args.parallel:
            cmd.extend(['-n', str(args.parallel)])
        
        if args.pattern:
            cmd.extend(['-k', args.pattern])
        
        if args.failed:
            cmd.append('--lf')
        
        test_commands.append((cmd, "All Tests"))
    
    # Run the test commands
    all_passed = True
    for cmd, description in test_commands:
        # Add common options to each command
        if args.verbose and '-v' not in cmd:
            cmd.append('-v')
        
        if args.slow and '--runslow' not in cmd:
            cmd.append('--runslow')
        
        if args.coverage and '--cov=src' not in cmd:
            cmd.extend(['--cov=src', '--cov-report=term-missing'])
        
        if args.html_report and '--cov-report=html' not in ' '.join(cmd):
            cmd.extend(['--cov-report=html:coverage_html'])
        
        if args.parallel and '-n' not in cmd:
            cmd.extend(['-n', str(args.parallel)])
        
        if args.pattern and '-k' not in cmd:
            cmd.extend(['-k', args.pattern])
        
        if args.failed and '--lf' not in cmd:
            cmd.append('--lf')
        
        success = run_command(cmd, description)
        all_passed = all_passed and success
    
    # Summary
    print(f"\n{'='*60}")
    if all_passed:
        print("🎉 All tests PASSED!")
        sys.exit(0)
    else:
        print("💥 Some tests FAILED!")
        sys.exit(1)

if __name__ == '__main__':
    main()