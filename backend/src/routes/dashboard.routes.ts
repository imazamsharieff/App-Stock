import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, requireCompany, AuthRequest } from '../middleware/auth.middleware';

const router = Router();
const prisma = new PrismaClient();

// Get dashboard statistics
router.get('/stats', authenticate, requireCompany, async (req: AuthRequest, res) => {
    try {
        const companyId = req.companyId!;

        // Total stock value
        const items = await prisma.item.findMany({
            where: { companyId, isActive: true },
            include: {
                vendors: {
                    include: {
                        vendor: true,
                    },
                },
            },
        });

        const totalStockValue = items.reduce((sum, item) => {
            const lastRate = item.vendors[0]?.lastRate || 0;
            return sum + (item.currentStock * lastRate);
        }, 0);

        // Items below reorder level
        const lowStockItems = items.filter(item => item.currentStock < item.minStockLevel);

        // Pending purchase orders
        const pendingPOs = await prisma.purchaseOrder.count({
            where: {
                companyId,
                status: { in: ['AWAITING_APPROVAL', 'APPROVED'] },
            },
        });

        // Recent activity
        const recentMovements = await prisma.inventoryMovement.findMany({
            where: { companyId },
            take: 10,
            orderBy: { createdAt: 'desc' },
            include: {
                item: true,
                user: {
                    select: {
                        firstName: true,
                        lastName: true,
                    },
                },
            },
        });

        const recentPOs = await prisma.purchaseOrder.findMany({
            where: { companyId },
            take: 5,
            orderBy: { createdAt: 'desc' },
            include: {
                vendor: true,
            },
        });

        res.json({
            success: true,
            data: {
                totalStockValue,
                lowStockCount: lowStockItems.length,
                pendingPOCount: pendingPOs,
                totalItems: items.length,
                recentActivity: [
                    ...recentMovements.map(m => ({
                        type: 'inventory',
                        id: m.id,
                        description: `${m.movementType} - ${m.item.name} (${m.quantity} ${m.item.unitOfMeasure})`,
                        user: `${m.user.firstName} ${m.user.lastName}`,
                        createdAt: m.createdAt,
                    })),
                    ...recentPOs.map(po => ({
                        type: 'purchase_order',
                        id: po.id,
                        description: `PO ${po.poNumber} - ${po.vendor.name}`,
                        status: po.status,
                        createdAt: po.createdAt,
                    })),
                ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 10),
            },
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to fetch dashboard stats',
        });
    }
});

// Get low stock items
router.get('/low-stock', authenticate, requireCompany, async (req: AuthRequest, res) => {
    try {
        const companyId = req.companyId!;

        const items = await prisma.item.findMany({
            where: {
                companyId,
                isActive: true,
            },
            include: {
                vendors: {
                    include: {
                        vendor: true,
                    },
                },
            },
        });

        const lowStockItems = items
            .filter(item => item.currentStock < item.minStockLevel)
            .map(item => ({
                ...item,
                stockStatus: item.currentStock === 0 ? 'OUT_OF_STOCK' : 'LOW_STOCK',
                deficit: item.minStockLevel - item.currentStock,
            }));

        res.json({
            success: true,
            data: lowStockItems,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to fetch low stock items',
        });
    }
});

// Get pending purchase orders
router.get('/pending-pos', authenticate, requireCompany, async (req: AuthRequest, res) => {
    try {
        const companyId = req.companyId!;

        const pendingPOs = await prisma.purchaseOrder.findMany({
            where: {
                companyId,
                status: { in: ['AWAITING_APPROVAL', 'APPROVED', 'SENT_TO_VENDOR'] },
            },
            include: {
                vendor: true,
                items: {
                    include: {
                        item: true,
                    },
                },
            },
            orderBy: { createdAt: 'desc' },
        });

        res.json({
            success: true,
            data: pendingPOs,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to fetch pending POs',
        });
    }
});

// Get vendor performance
router.get('/vendor-performance', authenticate, requireCompany, async (req: AuthRequest, res) => {
    try {
        const companyId = req.companyId!;

        const vendors = await prisma.vendor.findMany({
            where: { companyId, isActive: true },
            include: {
                purchaseOrders: {
                    where: {
                        status: { in: ['COMPLETE', 'CLOSED'] },
                    },
                },
            },
        });

        const vendorPerformance = vendors.map(vendor => ({
            id: vendor.id,
            name: vendor.name,
            rating: vendor.rating || 0,
            totalOrders: vendor.purchaseOrders.length,
            leadTimeDays: vendor.leadTimeDays || 0,
        }));

        res.json({
            success: true,
            data: vendorPerformance,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to fetch vendor performance',
        });
    }
});

export default router;
