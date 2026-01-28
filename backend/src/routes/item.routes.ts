import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, requireCompany, checkPermission, AuthRequest } from '../middleware/auth.middleware';

const router = Router();
const prisma = new PrismaClient();

// Get all items
router.get('/', authenticate, requireCompany, checkPermission('items', 'view'), async (req: AuthRequest, res) => {
    try {
        const companyId = req.companyId!;
        const { search, category, page = '1', limit = '20' } = req.query;

        const where: any = {
            companyId,
            isActive: true,
        };

        if (search) {
            where.OR = [
                { itemCode: { contains: search as string, mode: 'insensitive' } },
                { name: { contains: search as string, mode: 'insensitive' } },
            ];
        }

        if (category) {
            where.category = category;
        }

        const skip = (parseInt(page as string) - 1) * parseInt(limit as string);
        const take = parseInt(limit as string);

        const [items, total] = await Promise.all([
            prisma.item.findMany({
                where,
                include: {
                    vendors: {
                        include: {
                            vendor: true,
                        },
                    },
                },
                skip,
                take,
                orderBy: { createdAt: 'desc' },
            }),
            prisma.item.count({ where }),
        ]);

        const itemsWithStatus = items.map(item => ({
            ...item,
            stockStatus: item.currentStock === 0 ? 'OUT_OF_STOCK' :
                item.currentStock < item.minStockLevel ? 'LOW_STOCK' : 'OK',
        }));

        res.json({
            success: true,
            data: itemsWithStatus,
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
            message: error.message || 'Failed to fetch items',
        });
    }
});

// Create item
router.post('/', authenticate, requireCompany, checkPermission('items', 'add'), async (req: AuthRequest, res) => {
    try {
        const companyId = req.companyId!;
        const { name, category, unitOfMeasure, minStockLevel, notes, vendorIds } = req.body;

        // Generate item code
        const company = await prisma.company.findUnique({
            where: { id: companyId },
        });

        const itemCount = await prisma.item.count({
            where: { companyId },
        });

        const itemCode = `${company!.code}-${category.substring(0, 3).toUpperCase()}-${String(itemCount + 1).padStart(3, '0')}`;

        const item = await prisma.item.create({
            data: {
                companyId,
                itemCode,
                name,
                category,
                unitOfMeasure,
                minStockLevel: parseFloat(minStockLevel),
                notes,
                vendors: vendorIds ? {
                    create: vendorIds.map((vendorId: string) => ({
                        vendorId,
                    })),
                } : undefined,
            },
            include: {
                vendors: {
                    include: {
                        vendor: true,
                    },
                },
            },
        });

        res.status(201).json({
            success: true,
            message: 'Item created successfully',
            data: item,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to create item',
        });
    }
});

// Get item by ID
router.get('/:id', authenticate, requireCompany, checkPermission('items', 'view'), async (req: AuthRequest, res) => {
    try {
        const { id } = req.params;
        const companyId = req.companyId!;

        const item = await prisma.item.findFirst({
            where: { id, companyId },
            include: {
                vendors: {
                    include: {
                        vendor: true,
                    },
                },
                inventoryMovements: {
                    take: 10,
                    orderBy: { createdAt: 'desc' },
                    include: {
                        user: {
                            select: {
                                firstName: true,
                                lastName: true,
                            },
                        },
                    },
                },
            },
        });

        if (!item) {
            return res.status(404).json({
                success: false,
                message: 'Item not found',
            });
        }

        res.json({
            success: true,
            data: item,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to fetch item',
        });
    }
});

// Update item
router.put('/:id', authenticate, requireCompany, checkPermission('items', 'edit'), async (req: AuthRequest, res) => {
    try {
        const { id } = req.params;
        const companyId = req.companyId!;
        const { name, category, unitOfMeasure, minStockLevel, notes, vendorIds } = req.body;

        // Delete existing vendor mappings
        await prisma.itemVendor.deleteMany({
            where: { itemId: id },
        });

        const item = await prisma.item.update({
            where: { id },
            data: {
                name,
                category,
                unitOfMeasure,
                minStockLevel: parseFloat(minStockLevel),
                notes,
                vendors: vendorIds ? {
                    create: vendorIds.map((vendorId: string) => ({
                        vendorId,
                    })),
                } : undefined,
            },
            include: {
                vendors: {
                    include: {
                        vendor: true,
                    },
                },
            },
        });

        res.json({
            success: true,
            message: 'Item updated successfully',
            data: item,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to update item',
        });
    }
});

// Delete item
router.delete('/:id', authenticate, requireCompany, checkPermission('items', 'delete'), async (req: AuthRequest, res) => {
    try {
        const { id } = req.params;

        await prisma.item.update({
            where: { id },
            data: { isActive: false },
        });

        res.json({
            success: true,
            message: 'Item deleted successfully',
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to delete item',
        });
    }
});

export default router;
