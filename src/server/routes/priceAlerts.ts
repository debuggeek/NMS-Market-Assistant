import { Router } from 'express';
import { z } from 'zod';
import { PriceAlertService } from '../services/PriceAlertService.js';
import { validateRequest } from '../middleware/validation.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { NotFoundError } from '../middleware/errorHandler.js';

export const priceAlertsRouter = Router();
const alertService = new PriceAlertService();

// Validation schemas
const alertTypeEnum = z.enum(['price_drop', 'price_rise', 'profit_opportunity', 'volatility_high', 'best_buy', 'best_sell']);

const createAlertSchema = z.object({
  itemId: z.number().int().positive('Item ID must be a positive integer'),
  systemId: z.number().int().positive('System ID must be a positive integer').optional(),
  alertType: alertTypeEnum,
  targetPrice: z.number().positive('Target price must be positive').optional(),
  minProfitMargin: z.number().min(0).max(1000, 'Profit margin must be between 0-1000%').optional(),
  maxDistance: z.number().positive('Max distance must be positive').optional(),
  userId: z.string().optional(),
}).refine(data => {
  // Validate required fields based on alert type
  if ((data.alertType === 'price_drop' || data.alertType === 'price_rise') && !data.targetPrice) {
    return false;
  }
  if (data.alertType === 'profit_opportunity' && !data.minProfitMargin) {
    return false;
  }
  return true;
}, {
  message: 'Required fields missing for alert type'
});

const updateAlertSchema = z.object({
  alertType: alertTypeEnum.optional(),
  targetPrice: z.number().positive().optional(),
  minProfitMargin: z.number().min(0).max(1000).optional(),
  maxDistance: z.number().positive().optional(),
  isActive: z.boolean().optional(),
});

const alertQuerySchema = z.object({
  userId: z.string().optional(),
  alertType: alertTypeEnum.optional(),
  isActive: z.string().transform(val => val === 'true' ? true : val === 'false' ? false : undefined).optional(),
  itemId: z.string().transform(val => val ? parseInt(val, 10) : undefined).optional(),
  systemId: z.string().transform(val => val ? parseInt(val, 10) : undefined).optional(),
});

// GET /api/v1/alerts - Get all alerts
priceAlertsRouter.get('/',
  validateRequest({ query: alertQuerySchema }),
  asyncHandler(async (req, res) => {
    const { userId, alertType, isActive, itemId, systemId } = req.query;

    let alerts = alertService.getUserAlerts(userId as string);

    // Apply filters
    if (alertType) {
      alerts = alerts.filter(alert => alert.alertType === alertType);
    }
    if (isActive !== undefined) {
      alerts = alerts.filter(alert => alert.isActive === isActive);
    }
    if (itemId) {
      alerts = alerts.filter(alert => alert.itemId === itemId);
    }
    if (systemId) {
      alerts = alerts.filter(alert => alert.systemId === systemId);
    }

    const stats = alertService.getAlertStats(userId as string);

    res.json({
      data: alerts,
      count: alerts.length,
      stats,
      timestamp: new Date().toISOString(),
    });
  })
);

// GET /api/v1/alerts/check - Check all active alerts
priceAlertsRouter.get('/check',
  validateRequest({ query: z.object({ userId: z.string().optional() }) }),
  asyncHandler(async (req, res) => {
    const { userId } = req.query;

    const results = await alertService.checkAlerts(userId as string);
    const triggeredAlerts = results.filter(r => r.triggered);

    const summary = {
      totalChecked: results.length,
      triggered: triggeredAlerts.length,
      byPriority: {
        critical: triggeredAlerts.filter(r => r.priority === 'critical').length,
        high: triggeredAlerts.filter(r => r.priority === 'high').length,
        medium: triggeredAlerts.filter(r => r.priority === 'medium').length,
        low: triggeredAlerts.filter(r => r.priority === 'low').length,
      },
      byType: triggeredAlerts.reduce((acc, result) => {
        const type = result.alert.alertType;
        acc[type] = (acc[type] || 0) + 1;
        return acc;
      }, {} as Record<string, number>)
    };

    res.json({
      results,
      summary,
      timestamp: new Date().toISOString(),
    });
  })
);

// GET /api/v1/alerts/stats - Get alert statistics
priceAlertsRouter.get('/stats',
  validateRequest({ query: z.object({ userId: z.string().optional() }) }),
  asyncHandler(async (req, res) => {
    const { userId } = req.query;
    const stats = alertService.getAlertStats(userId as string);

    res.json({
      data: stats,
      timestamp: new Date().toISOString(),
    });
  })
);

// GET /api/v1/alerts/:alertId - Get alert by ID
priceAlertsRouter.get('/:alertId',
  asyncHandler(async (req, res) => {
    const { alertId } = req.params;
    const alert = alertService.getAlert(alertId);

    if (!alert) {
      throw new NotFoundError('Alert', alertId);
    }

    res.json({
      data: alert,
      timestamp: new Date().toISOString(),
    });
  })
);

// POST /api/v1/alerts - Create new alert
priceAlertsRouter.post('/',
  validateRequest({ body: createAlertSchema }),
  asyncHandler(async (req, res) => {
    const alertData = req.body;

    try {
      const alert = await alertService.createAlert(alertData);

      res.status(201).json({
        data: alert,
        message: `${alert.alertType.replace('_', ' ')} alert created for ${alert.metadata.itemName}`,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      if (error.message.includes('not found')) {
        throw new NotFoundError('Referenced entity', error.message);
      }
      throw error;
    }
  })
);

// PUT /api/v1/alerts/:alertId - Update alert
priceAlertsRouter.put('/:alertId',
  validateRequest({ body: updateAlertSchema }),
  asyncHandler(async (req, res) => {
    const { alertId } = req.params;
    const updates = req.body;

    const existingAlert = alertService.getAlert(alertId);
    if (!existingAlert) {
      throw new NotFoundError('Alert', alertId);
    }

    const updatedAlert = alertService.updateAlert(alertId, updates);

    if (!updatedAlert) {
      throw new Error('Failed to update alert');
    }

    res.json({
      data: updatedAlert,
      message: 'Alert updated successfully',
      timestamp: new Date().toISOString(),
    });
  })
);

// PATCH /api/v1/alerts/:alertId/toggle - Toggle alert active status
priceAlertsRouter.patch('/:alertId/toggle',
  asyncHandler(async (req, res) => {
    const { alertId } = req.params;

    const existingAlert = alertService.getAlert(alertId);
    if (!existingAlert) {
      throw new NotFoundError('Alert', alertId);
    }

    const updatedAlert = alertService.updateAlert(alertId, {
      isActive: !existingAlert.isActive
    });

    if (!updatedAlert) {
      throw new Error('Failed to toggle alert status');
    }

    res.json({
      data: updatedAlert,
      message: `Alert ${updatedAlert.isActive ? 'activated' : 'deactivated'}`,
      timestamp: new Date().toISOString(),
    });
  })
);

// DELETE /api/v1/alerts/:alertId - Delete alert
priceAlertsRouter.delete('/:alertId',
  asyncHandler(async (req, res) => {
    const { alertId } = req.params;

    const existingAlert = alertService.getAlert(alertId);
    if (!existingAlert) {
      throw new NotFoundError('Alert', alertId);
    }

    const deleted = alertService.deleteAlert(alertId);

    if (!deleted) {
      throw new Error('Failed to delete alert');
    }

    res.json({
      message: `Alert for ${existingAlert.metadata.itemName} deleted successfully`,
      deletedId: alertId,
      timestamp: new Date().toISOString(),
    });
  })
);

// POST /api/v1/alerts/bulk-check - Check specific alerts by IDs
priceAlertsRouter.post('/bulk-check',
  validateRequest({
    body: z.object({
      alertIds: z.array(z.string()).min(1, 'At least one alert ID required'),
      userId: z.string().optional(),
    })
  }),
  asyncHandler(async (req, res) => {
    const { alertIds, userId } = req.body;

    const results = [];
    const errors = [];

    for (const alertId of alertIds) {
      try {
        const alert = alertService.getAlert(alertId);
        if (!alert) {
          errors.push({ alertId, error: 'Alert not found' });
          continue;
        }

        if (userId && alert.userId !== userId) {
          errors.push({ alertId, error: 'Access denied' });
          continue;
        }

        const checkResults = await alertService.checkAlerts(userId);
        const result = checkResults.find(r => r.alert.id === alertId);

        if (result) {
          results.push(result);
        } else {
          errors.push({ alertId, error: 'Alert check failed' });
        }
      } catch (error) {
        errors.push({ alertId, error: error.message });
      }
    }

    const summary = {
      totalRequested: alertIds.length,
      successful: results.length,
      errors: errors.length,
      triggered: results.filter(r => r.triggered).length
    };

    res.json({
      results,
      errors,
      summary,
      timestamp: new Date().toISOString(),
    });
  })
);

// GET /api/v1/alerts/templates - Get alert templates for common scenarios
priceAlertsRouter.get('/templates',
  asyncHandler(async (req, res) => {
    const templates = [
      {
        name: 'Price Drop Alert',
        description: 'Get notified when an item\'s buy price drops below a target',
        alertType: 'price_drop',
        requiredFields: ['itemId', 'targetPrice'],
        optionalFields: ['systemId'],
        example: {
          itemId: 1,
          alertType: 'price_drop',
          targetPrice: 50000
        }
      },
      {
        name: 'Price Rise Alert',
        description: 'Get notified when an item\'s sell price rises above a target',
        alertType: 'price_rise',
        requiredFields: ['itemId', 'targetPrice'],
        optionalFields: ['systemId'],
        example: {
          itemId: 1,
          alertType: 'price_rise',
          targetPrice: 80000
        }
      },
      {
        name: 'Profit Opportunity Alert',
        description: 'Get notified when profitable trade opportunities become available',
        alertType: 'profit_opportunity',
        requiredFields: ['itemId', 'minProfitMargin'],
        optionalFields: ['maxDistance'],
        example: {
          itemId: 1,
          alertType: 'profit_opportunity',
          minProfitMargin: 25,
          maxDistance: 1000
        }
      },
      {
        name: 'High Volatility Alert',
        description: 'Get notified when market volatility is high (risky but profitable)',
        alertType: 'volatility_high',
        requiredFields: ['itemId'],
        optionalFields: ['systemId'],
        example: {
          itemId: 1,
          alertType: 'volatility_high'
        }
      },
      {
        name: 'Best Buy Price Alert',
        description: 'Get notified about the current best buy price for an item',
        alertType: 'best_buy',
        requiredFields: ['itemId'],
        optionalFields: [],
        example: {
          itemId: 1,
          alertType: 'best_buy'
        }
      },
      {
        name: 'Best Sell Price Alert',
        description: 'Get notified about the current best sell price for an item',
        alertType: 'best_sell',
        requiredFields: ['itemId'],
        optionalFields: [],
        example: {
          itemId: 1,
          alertType: 'best_sell'
        }
      }
    ];

    res.json({
      data: templates,
      count: templates.length,
      timestamp: new Date().toISOString(),
    });
  })
);