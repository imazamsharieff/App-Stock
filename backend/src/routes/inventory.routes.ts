import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, requireCompany, checkPermission, AuthRequest } from '../middleware/auth.middleware';

const router = Router();
const prisma = new PrismaClient();

// Stock In
router.post('/stock-in', authenticate, requireCompany, checkPermission('inventory', 'add'), async (req: AuthRequest, res) => {
    try {
        const companyId = req.companyId!;
        const userId = req.user!.id;
        const { itemId, quantity, unitCost, referenceNumber, qcStatus } = req.body;

        const movement = await prisma.inventoryMovement.create({
            data: {
                companyId,
                itemId,
                movementType: 'STOCK_IN',
                quantity: parseFloat(quantity),
                unitCost: parseFloat(unitCost),
                totalCost: parseFloat(quantity) * parseFloat(unitCost),
                referenceNumber,
                qcStatus,
                userId,
            },
            include: {
                item: true,
            },
        });

        // Update item stock
        await prisma.item.update({
            where: { id: itemId },
            data: {
                currentStock: {
                    increment: parseFloat(quantity),
                },
            },
        });

        res.status(201).json({
            success: true,
            message: 'Stock in recorded successfully',
            data: movement,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to record stock in',
        });
    }
});

// Stock Out
router.post('/stock-out', authenticate, requireCompany, checkPermission('inventory', 'add'), async (req: AuthRequest, res) => {
    try {
        const companyId = req.companyId!;
        const userId = req.user!.id;
        const { itemId, quantity, destination, reason } = req.body;

        // Check if sufficient stock available
        const item = await prisma.item.findUnique({
            where: { id: itemId },
        });

        if (!item || item.currentStock < parseFloat(quantity)) {
            return res.status(400).json({
                success: false,
                message: 'Insufficient stock available',
            });
        }

        const movement = await prisma.inventoryMovement.create({
            data: {
                companyId,
                itemId,
                movementType: 'STOCK_OUT',
                quantity: -parseFloat(quantity),
                destination,
                reason,
                userId,
            },
            include: {
                item: true,
            },
        });

        // Update item stock
        await prisma.item.update({
            where: { id: itemId },
            data: {
                currentStock: {
                    decrement: parseFloat(quantity),
                },
            },
        });

        // Check if stock is below minimum and create notification
        const updatedItem = await prisma.item.findUnique({
            where: { id: itemId },
        });

        if (updatedItem && updatedItem.currentStock < updatedItem.minStockLevel) {
            // Get all users with access to this company
            const userAccess = await prisma.userCompanyAccess.findMany({
                where: { companyId, isActive: true },
            });

            for (const access of userAccess) {
                await prisma.notification.create({
                    data: {
                        companyId,
                        userId: access.userId,
                        type: 'LOW_STOCK',
                        title: 'Low Stock Alert',
                        message: `Item "${updatedItem.name}" is below minimum stock level`,
                        metadata: {
                            itemId: updatedItem.id,
                            currentStock: updatedItem.currentStock,
                            minStockLevel: updatedItem.minStockLevel,
                        },
                    },
                });
            }
        }

        res.status(201).json({
            success: true,
            message: 'Stock out recorded successfully',
            data: movement,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to record stock out',
        });
    }
});

// Create Adjustment
router.post('/adjustment', authenticate, requireCompany, checkPermission('inventory', 'add'), async (req: AuthRequest, res) => {
    try {
        const companyId = req.companyId!;
        const userId = req.user!.id;
        const { itemId, quantity, reason } = req.body;

        const movement = await prisma.inventoryMovement.create({
            data: {
                companyId,
                itemId,
                movementType: 'ADJUSTMENT',
                quantity: parseFloat(quantity),
                reason,
                userId,
            },
            include: {
                item: true,
            },
        });

        res.status(201).json({
            success: true,
            message: 'Adjustment created successfully. Awaiting approval.',
            data: movement,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to create adjustment',
        });
    }
});

// Approve Adjustment
router.put('/adjustment/:id/approve', authenticate, requireCompany, checkPermission('inventory', 'approve'), async (req: AuthRequest, res) => {
    try {
        const { id } = req.params;
        const userId = req.user!.id;

        const movement = await prisma.inventoryMovement.findUnique({
            where: { id },
            include: { item: true },
        });

        if (!movement || movement.movementType !== 'ADJUSTMENT') {
            return res.status(404).json({
                success: false,
                message: 'Adjustment not found',
            });
        }

        if (movement.approvedBy) {
            return res.status(400).json({
                success: false,
                message: 'Adjustment already approved',
            });
        }

        // Update movement
        const updatedMovement = await prisma.inventoryMovement.update({
            where: { id },
            data: {
                approvedBy: userId,
                approvedAt: new Date(),
            },
            include: {
                item: true,
            },
        });

        // Update item stock
        await prisma.item.update({
            where: { id: movement.itemId },
            data: {
                currentStock: {
                    increment: movement.quantity,
                },
            },
        });

        res.json({
            success: true,
            message: 'Adjustment approved successfully',
            data: updatedMovement,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to approve adjustment',
        });
    }
});

// Get inventory movements
router.get('/movements', authenticate, requireCompany, checkPermission('inventory', 'view'), async (req: AuthRequest, res) => {
    try {
        const companyId = req.companyId!;
        const { itemId, movementType, page = '1', limit = '50' } = req.query;

        const where: any = { companyId };

        if (itemId) {
            where.itemId = itemId;
        }

        if (movementType) {
            where.movementType = movementType;
        }

        const skip = (parseInt(page as string) - 1) * parseInt(limit as string);
        const take = parseInt(limit as string);

        const [movements, total] = await Promise.all([
            prisma.inventoryMovement.findMany({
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
                skip,
                take,
                orderBy: { createdAt: 'desc' },
            }),
            prisma.inventoryMovement.count({ where }),
        ]);

        res.json({
            success: true,
            data: movements,
            pagination: {
                page: parseInt(page as string),
                limit: parseInt(limit as string),
                total,
                totalPages: Math.ceil(total / parseInt(limit as string)),
            },
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to fetch movements',
        });
    }
});

// Get current stock levels
router.get('/current-stock', authenticate, requireCompany, checkPermission('inventory', 'view'), async (req: AuthRequest, res) => {
    try {
        const companyId = req.companyId!;

        const items = await prisma.item.findMany({
            where: { companyId, isActive: true },
            select: {
                id: true,
                itemCode: true,
                name: true,
                category: true,
                unitOfMeasure: true,
                currentStock: true,
                minStockLevel: true,
            },
            orderBy: { name: 'asc' },
        });

        const stockLevels = items.map(item => ({
            ...item,
            stockStatus: item.currentStock === 0 ? 'OUT_OF_STOCK' :
                item.currentStock < item.minStockLevel ? 'LOW_STOCK' : 'OK',
        }));

        res.json({
            success: true,
            data: stockLevels,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to fetch stock levels',
        });
    }
});

export default router;
