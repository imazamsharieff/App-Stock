import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, requireCompany, checkPermission, AuthRequest } from '../middleware/auth.middleware';

const router = Router();
const prisma = new PrismaClient();

// Stock Ledger Report
router.get('/stock-ledger', authenticate, requireCompany, checkPermission('reports', 'view'), async (req: AuthRequest, res) => {
    try {
        const companyId = req.companyId!;
        const { itemId, startDate, endDate } = req.query;

        const where: any = { companyId };

        if (itemId) {
            where.itemId = itemId;
        }

        if (startDate || endDate) {
            where.createdAt = {};
            if (startDate) {
                where.createdAt.gte = new Date(startDate as string);
            }
            if (endDate) {
                where.createdAt.lte = new Date(endDate as string);
            }
        }

        const movements = await prisma.inventoryMovement.findMany({
            where,
            include: {
                item: true,
                user: {
                    select: {
                        firstName: true,
                        lastName: true,
                    },
                },
            },
            orderBy: { createdAt: 'asc' },
        });

        res.json({
            success: true,
            data: movements,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to generate stock ledger report',
        });
    }
});

// Consumption Summary Report
router.get('/consumption', authenticate, requireCompany, checkPermission('reports', 'view'), async (req: AuthRequest, res) => {
    try {
        const companyId = req.companyId!;
        const { startDate, endDate } = req.query;

        const where: any = {
            companyId,
            movementType: 'STOCK_OUT',
        };

        if (startDate || endDate) {
            where.createdAt = {};
            if (startDate) {
                where.createdAt.gte = new Date(startDate as string);
            }
            if (endDate) {
                where.createdAt.lte = new Date(endDate as string);
            }
        }

        const movements = await prisma.inventoryMovement.findMany({
            where,
            include: {
                item: true,
            },
        });

        // Group by item
        const consumption = movements.reduce((acc: any, movement) => {
            const itemId = movement.itemId;
            if (!acc[itemId]) {
                acc[itemId] = {
                    item: movement.item,
                    totalQuantity: 0,
                    movements: [],
                };
            }
            acc[itemId].totalQuantity += Math.abs(movement.quantity);
            acc[itemId].movements.push(movement);
            return acc;
        }, {});

        res.json({
            success: true,
            data: Object.values(consumption),
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to generate consumption report',
        });
    }
});

// Vendor Performance Report
router.get('/vendor-performance', authenticate, requireCompany, checkPermission('reports', 'view'), async (req: AuthRequest, res) => {
    try {
        const companyId = req.companyId!;

        const vendors = await prisma.vendor.findMany({
            where: { companyId, isActive: true },
            include: {
                purchaseOrders: {
                    include: {
                        items: true,
                    },
                },
            },
        });

        const performance = vendors.map(vendor => {
            const totalOrders = vendor.purchaseOrders.length;
            const completedOrders = vendor.purchaseOrders.filter(po => po.status === 'COMPLETE' || po.status === 'CLOSED').length;
            const totalSpend = vendor.purchaseOrders.reduce((sum, po) => sum + po.grandTotal, 0);

            // Calculate average delivery time
            const completedPOs = vendor.purchaseOrders.filter(po => po.status === 'COMPLETE' || po.status === 'CLOSED');
            const avgDeliveryTime = completedPOs.length > 0
                ? completedPOs.reduce((sum, po) => {
                    const created = new Date(po.createdAt);
                    const updated = new Date(po.updatedAt);
                    return sum + (updated.getTime() - created.getTime()) / (1000 * 60 * 60 * 24);
                }, 0) / completedPOs.length
                : 0;

            return {
                vendor: {
                    id: vendor.id,
                    name: vendor.name,
                    rating: vendor.rating,
                    leadTimeDays: vendor.leadTimeDays,
                },
                totalOrders,
                completedOrders,
                totalSpend,
                avgDeliveryTime: Math.round(avgDeliveryTime),
                completionRate: totalOrders > 0 ? (completedOrders / totalOrders) * 100 : 0,
            };
        });

        res.json({
            success: true,
            data: performance,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to generate vendor performance report',
        });
    }
});

// Pending/Overdue POs Report
router.get('/pending-pos', authenticate, requireCompany, checkPermission('reports', 'view'), async (req: AuthRequest, res) => {
    try {
        const companyId = req.companyId!;

        const pendingPOs = await prisma.purchaseOrder.findMany({
            where: {
                companyId,
                status: { in: ['AWAITING_APPROVAL', 'APPROVED', 'SENT_TO_VENDOR', 'PARTIALLY_RECEIVED'] },
            },
            include: {
                vendor: true,
                items: {
                    include: {
                        item: true,
                    },
                },
            },
            orderBy: { expectedDeliveryDate: 'asc' },
        });

        const today = new Date();
        const categorized = {
            awaiting_approval: pendingPOs.filter(po => po.status === 'AWAITING_APPROVAL'),
            overdue: pendingPOs.filter(po => po.expectedDeliveryDate && new Date(po.expectedDeliveryDate) < today),
            upcoming: pendingPOs.filter(po => po.expectedDeliveryDate && new Date(po.expectedDeliveryDate) >= today),
        };

        res.json({
            success: true,
            data: categorized,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to generate pending POs report',
        });
    }
});

// Forecast Report (90-day usage)
router.get('/forecast', authenticate, requireCompany, checkPermission('reports', 'view'), async (req: AuthRequest, res) => {
    try {
        const companyId = req.companyId!;

        const ninetyDaysAgo = new Date();
        ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

        const movements = await prisma.inventoryMovement.findMany({
            where: {
                companyId,
                movementType: 'STOCK_OUT',
                createdAt: { gte: ninetyDaysAgo },
            },
            include: {
                item: true,
            },
        });

        // Group by item and calculate average daily usage
        const forecast = movements.reduce((acc: any, movement) => {
            const itemId = movement.itemId;
            if (!acc[itemId]) {
                acc[itemId] = {
                    item: movement.item,
                    totalUsage: 0,
                    avgDailyUsage: 0,
                    daysUntilReorder: 0,
                    suggestedOrderQty: 0,
                };
            }
            acc[itemId].totalUsage += Math.abs(movement.quantity);
            return acc;
        }, {});

        // Calculate forecasts
        Object.values(forecast).forEach((item: any) => {
            item.avgDailyUsage = item.totalUsage / 90;
            item.daysUntilReorder = item.item.currentStock / item.avgDailyUsage;
            item.suggestedOrderQty = Math.max(0, item.item.minStockLevel * 2 - item.item.currentStock);
        });

        res.json({
            success: true,
            data: Object.values(forecast),
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to generate forecast report',
        });
    }
});

export default router;
