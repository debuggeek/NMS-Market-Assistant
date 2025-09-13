# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a No Man's Sky Market Assistant - a comprehensive application for tracking and analyzing system market prices for optimal trading strategies. The project is in early planning stages.

## Architecture

The project is planned as a web application with the following architecture:

### Database Schema
- **Items**: ID, name, avg_price 
- **Systems**: name, coordinates, economy type, conflict level
- **Prices**: item_id, system_id, buy_price, sell_price, timestamp

### Core Components
- Market price tracking system
- Trade route optimization engine
- Data management layer with validation and duplicate detection
- Analysis tools for profit calculations and market indicators

## Current State

The project currently contains these planning documents:
- `PROJECT_PLAN.md`: Detailed development plan and feature specifications
- `TEST_SPEC.md`: Comprehensive test specifications covering unit, integration, and E2E tests
- `TASKS.md`: Break down of the steps to be executed.  Upon completing a task make sure to check off completed work
- `RULES.md` : Engineering rules to follow

## Development Approach

When beginning implementation, consider:
1. Technology stack selection (React/Vue + Node.js backend mentioned in plan)
2. Database implementation for the defined schema
3. Data input methods (manual entry, save file parsing)
4. API design for CRUD operations and trade route calculations
5. User interface for price tracking and market analysis

## Key Features to Implement

- Real-time price comparison across systems
- Trade route suggestions based on current inventory
- Market demand/supply indicators
- Data export for external tools
- Price alerts for favorable trading conditions