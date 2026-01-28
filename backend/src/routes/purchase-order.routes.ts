import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, requireCompany, checkPermission, AuthRequest } from '../middleware/auth.middleware';

const router = Router();
const prisma = new PrismaClient();

// Get all purchase orders
router.get('/', authenticate, requireCompany, checkPermission('purchase_orders', 'view'), async (req: AuthRequest, res) => {
    try {
        const companyId = req.companyId!;
        const { status, vendorId, page = '1', limit = '20' } = req.query;

        const where: any = { companyId };

        if (status) {
            where.status = status;
        }

        if (vendorId) {
            where.vendorId = vendorId;
        }

        const skip = (parseInt(page as string) - 1) * parseInt(limit as string);
        const take = parseInt(limit as string);

        const [purchaseOrders, total] = await Promise.all([
            prisma.purchaseOrder.findMany({
                where,
                include: {
                    vendor: true,
                    items: {
                        include: {
                            item: true,
                        },
                    },
                    createdBy: {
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
            prisma.purchaseOrder.count({ where }),
        ]);

        res.json({
            success: true,
            data: purchaseOrders,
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
            message: error.message || 'Failed to fetch purchase orders',
        });
    }
});

// Create purchase order
router.post('/', authenticate, requireCompany, checkPermission('purchase_orders', 'add'), async (req: AuthRequest, res) => {
    try {
        const companyId = req.companyId!;
        const userId = req.user!.id;
        const { vendorId, expectedDeliveryDate, notes, items } = req.body;

        // Get company settings
        const settings = await prisma.companySettings.findUnique({
            where: { companyId },
        });

        const company = await prisma.company.findUnique({
            where: { id: companyId },
        });

        // Generate PO number with year: {CODE}-PO-YYYY-####
        const currentYear = new Date().getFullYear();
        const poCount = await prisma.purchaseOrder.count({
            where: {
                companyId,
                poNumber: {
                    contains: `-PO-${currentYear}-`
                }
            },
        });

        const poNumber = `${company!.code}-PO-${currentYear}-${String(poCount + 1).padStart(4, '0')}`;

        // Calculate totals
        let totalAmount = 0;
        let gstAmount = 0;

        const poItems = items.map((item: any) => {
            const itemTotal = parseFloat(item.quantity) * parseFloat(item.rate);
            const itemGst = itemTotal * (parseFloat(item.gstPercent) / 100);
            totalAmount += itemTotal;
            gstAmount += itemGst;

            return {
                itemId: item.itemId,
                quantity: parseFloat(item.quantity),
                rate: parseFloat(item.rate),
                gstPercent: parseFloat(item.gstPercent),
                gstAmount: itemGst,
                totalAmount: itemTotal + itemGst,
            };
        });

        const grandTotal = totalAmount + gstAmount;

        // Calculate valid until date (30 days from now)
        const validUntil = new Date();
        validUntil.setDate(validUntil.getDate() + 30);

        const purchaseOrder = await prisma.purchaseOrder.create({
            data: {
                companyId,
                poNumber,
                vendorId,
                status: 'ISSUED_TO_VENDOR', // Auto-set to ISSUED_TO_VENDOR
                expectedDeliveryDate: expectedDeliveryDate ? new Date(expectedDeliveryDate) : validUntil,
                totalAmount,
                gstAmount,
                grandTotal,
                notes,
                createdById: userId,
                items: {
                    create: poItems,
                },
                timeline: {
                    create: {
                        status: 'ISSUED_TO_VENDOR',
                        notes: 'Purchase order issued to vendor',
                    },
                },
            },
            include: {
                vendor: true,
                items: {
                    include: {
                        item: true,
                    },
                },
            },
        });

        res.status(201).json({
            success: true,
            message: 'Purchase order issued to vendor successfully',
            data: purchaseOrder,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to create purchase order',
        });
    }
});

// Download PO as PDF (must be before /:id route)
router.get('/:id/pdf', authenticate, requireCompany, checkPermission('purchase_orders', 'view'), async (req: AuthRequest, res) => {
    try {
        console.log('PDF download requested for PO:', req.params.id);
        const { id } = req.params;
        const companyId = req.companyId!;

        const purchaseOrder = await prisma.purchaseOrder.findFirst({
            where: { id, companyId },
            include: {
                vendor: true,
                company: true,
                items: {
                    include: {
                        item: true,
                    },
                },
            },
        });

        if (!purchaseOrder) {
            return res.status(404).json({
                success: false,
                message: 'Purchase order not found',
            });
        }

        // Get company settings for terms & conditions
        const settings = await prisma.companySettings.findUnique({
            where: { companyId },
        });

        // Import PDF service
        const { PDFService } = await import('../services/pdf.service');
        const pdfService = new PDFService();

        // Prepare PO data
        const poData = {
            poNumber: purchaseOrder.poNumber,
            poDate: purchaseOrder.createdAt,
            validUntil: purchaseOrder.expectedDeliveryDate || new Date(),
            company: {
                name: purchaseOrder.company.name,
                code: purchaseOrder.company.code,
                address: purchaseOrder.company.address || undefined,
                city: purchaseOrder.company.city || undefined,
                state: purchaseOrder.company.state || undefined,
                pincode: purchaseOrder.company.pincode || undefined,
                gstNumber: purchaseOrder.company.gstNumber || undefined,
                phone: purchaseOrder.company.phone || undefined,
                email: purchaseOrder.company.email || undefined,
            },
            vendor: {
                name: purchaseOrder.vendor.name,
                address: purchaseOrder.vendor.address || undefined,
                gstNumber: purchaseOrder.vendor.gstNumber || undefined,
                contactNumber: purchaseOrder.vendor.contactNumber || undefined,
            },
            items: purchaseOrder.items.map((item, index) => ({
                slNo: index + 1,
                productName: item.item.name,
                unitPrice: item.rate,
                quantity: item.quantity,
                gstPercent: item.gstPercent,
                lineAmount: item.totalAmount,
            })),
            grossTotal: purchaseOrder.totalAmount,
            gstTotal: purchaseOrder.gstAmount,
            netPayable: purchaseOrder.grandTotal,
            termsAndConditions: settings?.poTermsAndConditions || undefined,
        };

        // Generate PDF
        const pdfBuffer = await pdfService.generatePurchaseOrderPDF(poData);

        // Set response headers
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="PO-${purchaseOrder.poNumber}.pdf"`);
        res.setHeader('Content-Length', pdfBuffer.length);

        // Send PDF
        res.send(pdfBuffer);
    } catch (error: any) {
        console.error('PDF generation error:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to generate PDF',
        });
    }
});

// Get purchase order by ID
router.get('/:id', authenticate, requireCompany, checkPermission('purchase_orders', 'view'), async (req: AuthRequest, res) => {
    try {
        const { id } = req.params;
        const companyId = req.companyId!;

        const purchaseOrder = await prisma.purchaseOrder.findFirst({
            where: { id, companyId },
            include: {
                vendor: true,
                items: {
                    include: {
                        item: true,
                    },
                },
                createdBy: {
                    select: {
                        firstName: true,
                        lastName: true,
                        email: true,
                    },
                },
                approvedBy: {
                    select: {
                        firstName: true,
                        lastName: true,
                        email: true,
                    },
                },
                timeline: {
                    orderBy: { createdAt: 'asc' },
                },
                attachments: true,
            },
        });

        if (!purchaseOrder) {
            return res.status(404).json({
                success: false,
                message: 'Purchase order not found',
            });
        }

        res.json({
            success: true,
            data: purchaseOrder,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to fetch purchase order',
        });
    }
});

// Update purchase order (only for ISSUED_TO_VENDOR status)
router.put('/:id', authenticate, requireCompany, checkPermission('purchase_orders', 'edit'), async (req: AuthRequest, res) => {
    try {
        const { id } = req.params;
        const { vendorId, expectedDeliveryDate, notes, items } = req.body;

        // Check if PO can be edited (only ISSUED_TO_VENDOR status)
        const existingPO = await prisma.purchaseOrder.findUnique({
            where: { id },
        });

        if (!existingPO || existingPO.status !== 'ISSUED_TO_VENDOR') {
            return res.status(400).json({
                success: false,
                message: 'Only purchase orders with ISSUED_TO_VENDOR status can be edited',
            });
        }

        // Delete existing items
        await prisma.purchaseOrderItem.deleteMany({
            where: { purchaseOrderId: id },
        });

        // Calculate new totals
        let totalAmount = 0;
        let gstAmount = 0;

        const poItems = items.map((item: any) => {
            const itemTotal = parseFloat(item.quantity) * parseFloat(item.rate);
            const itemGst = itemTotal * (parseFloat(item.gstPercent) / 100);
            totalAmount += itemTotal;
            gstAmount += itemGst;

            return {
                itemId: item.itemId,
                quantity: parseFloat(item.quantity),
                rate: parseFloat(item.rate),
                gstPercent: parseFloat(item.gstPercent),
                gstAmount: itemGst,
                totalAmount: itemTotal + itemGst,
            };
        });

        const grandTotal = totalAmount + gstAmount;

        const purchaseOrder = await prisma.purchaseOrder.update({
            where: { id },
            data: {
                vendorId,
                expectedDeliveryDate: expectedDeliveryDate ? new Date(expectedDeliveryDate) : null,
                totalAmount,
                gstAmount,
                grandTotal,
                notes,
                items: {
                    create: poItems,
                },
            },
            include: {
                vendor: true,
                items: {
                    include: {
                        item: true,
                    },
                },
            },
        });

        res.json({
            success: true,
            message: 'Purchase order updated successfully',
            data: purchaseOrder,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to update purchase order',
        });

        // Download PO as PDF
        router.get('/:id/pdf', authenticate, requireCompany, checkPermission('purchase_orders', 'view'), async (req: AuthRequest, res) => {
            try {
                const { id } = req.params;
                const companyId = req.companyId!;

                const purchaseOrder = await prisma.purchaseOrder.findFirst({
                    where: { id, companyId },
                    include: {
                        vendor: true,
                        company: true,
                        items: {
                            include: {
                                item: true,
                            },
                        },
                    },
                });

                if (!purchaseOrder) {
                    return res.status(404).json({
                        success: false,
                        message: 'Purchase order not found',
                    });
                }

                // Get company settings for terms & conditions
                const settings = await prisma.companySettings.findUnique({
                    where: { companyId },
                });

                // Import PDF service
                const { PDFService } = await import('../services/pdf.service');
                const pdfService = new PDFService();

                // Prepare PO data
                const poData = {
                    poNumber: purchaseOrder.poNumber,
                    poDate: purchaseOrder.createdAt,
                    validUntil: purchaseOrder.expectedDeliveryDate || new Date(),
                    company: {
                        name: purchaseOrder.company.name,
                        code: purchaseOrder.company.code,
                        address: purchaseOrder.company.address || undefined,
                        city: purchaseOrder.company.city || undefined,
                        state: purchaseOrder.company.state || undefined,
                        pincode: purchaseOrder.company.pincode || undefined,
                        gstNumber: purchaseOrder.company.gstNumber || undefined,
                        phone: purchaseOrder.company.phone || undefined,
                        email: purchaseOrder.company.email || undefined,
                    },
                    vendor: {
                        name: purchaseOrder.vendor.name,
                        address: purchaseOrder.vendor.address || undefined,
                        gstNumber: purchaseOrder.vendor.gstNumber || undefined,
                        contactNumber: purchaseOrder.vendor.contactNumber || undefined,
                    },
                    items: purchaseOrder.items.map((item, index) => ({
                        slNo: index + 1,
                        productName: item.item.name,
                        unitPrice: item.rate,
                        quantity: item.quantity,
                        gstPercent: item.gstPercent,
                        lineAmount: item.totalAmount,
                    })),
                    grossTotal: purchaseOrder.totalAmount,
                    gstTotal: purchaseOrder.gstAmount,
                    netPayable: purchaseOrder.grandTotal,
                    termsAndConditions: settings?.poTermsAndConditions || undefined,
                };

                // Generate PDF
                const pdfBuffer = await pdfService.generatePurchaseOrderPDF(poData);

                // Set response headers
                res.setHeader('Content-Type', 'application/pdf');
                res.setHeader('Content-Disposition', `attachment; filename="PO-${purchaseOrder.poNumber}.pdf"`);
                res.setHeader('Content-Length', pdfBuffer.length);

                // Send PDF
                res.send(pdfBuffer);
            } catch (error: any) {
                console.error('PDF generation error:', error);
                res.status(500).json({
                    success: false,
                    message: error.message || 'Failed to generate PDF',
                });
            }
        });


    }
});



// Receive items
router.post('/:id/receive', authenticate, requireCompany, checkPermission('inventory', 'add'), async (req: AuthRequest, res) => {
    try {
        const { id } = req.params;
        const { receivedItems } = req.body; // Array of { itemId, quantity }

        const purchaseOrder = await prisma.purchaseOrder.findUnique({
            where: { id },
            include: {
                items: true,
            },
        });

        if (!purchaseOrder) {
            return res.status(404).json({
                success: false,
                message: 'Purchase order not found',
            });
        }

        // Update received quantities
        for (const received of receivedItems) {
            const poItem = purchaseOrder.items.find(item => item.itemId === received.itemId);
            if (poItem) {
                await prisma.purchaseOrderItem.update({
                    where: { id: poItem.id },
                    data: {
                        receivedQty: {
                            increment: parseFloat(received.quantity),
                        },
                    },
                });

                // Update item stock
                await prisma.item.update({
                    where: { id: received.itemId },
                    data: {
                        currentStock: {
                            increment: parseFloat(received.quantity),
                        },
                    },
                });

                // Create inventory movement
                await prisma.inventoryMovement.create({
                    data: {
                        companyId: purchaseOrder.companyId,
                        itemId: received.itemId,
                        movementType: 'STOCK_IN',
                        quantity: parseFloat(received.quantity),
                        unitCost: poItem.rate,
                        totalCost: parseFloat(received.quantity) * poItem.rate,
                        referenceNumber: purchaseOrder.poNumber,
                        userId: req.user!.id,
                    },
                });
            }
        }

        // Check if all items are fully received
        const updatedPO = await prisma.purchaseOrder.findUnique({
            where: { id },
            include: {
                items: true,
            },
        });

        const allReceived = updatedPO!.items.every(item => item.receivedQty >= item.quantity);
        const partiallyReceived = updatedPO!.items.some(item => item.receivedQty > 0);

        const newStatus = allReceived ? 'COMPLETE' : partiallyReceived ? 'PARTIALLY_RECEIVED' : purchaseOrder.status;

        const finalPO = await prisma.purchaseOrder.update({
            where: { id },
            data: {
                status: newStatus,
                timeline: {
                    create: {
                        status: newStatus,
                        notes: `Items received`,
                    },
                },
            },
        });

        res.json({
            success: true,
            message: 'Items received successfully',
            data: finalPO,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to receive items',
        });
    }
});

// Delete purchase order
router.delete('/:id', authenticate, requireCompany, checkPermission('purchase_orders', 'delete'), async (req: AuthRequest, res) => {
    try {
        const { id } = req.params;

        const purchaseOrder = await prisma.purchaseOrder.findUnique({
            where: { id },
        });

        if (!purchaseOrder || (purchaseOrder.status !== 'ISSUED_TO_VENDOR' && purchaseOrder.status !== 'DRAFT')) {
            return res.status(400).json({
                success: false,
                message: 'Only purchase orders with ISSUED_TO_VENDOR or DRAFT status can be deleted',
            });
        }

        await prisma.purchaseOrder.delete({
            where: { id },
        });

        res.json({
            success: true,
            message: 'Purchase order deleted successfully',
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to delete purchase order',
        });
    }
});

// Get auto-reorder suggestions
router.get('/auto-reorder/suggestions', authenticate, requireCompany, checkPermission('purchase_orders', 'view'), async (req: AuthRequest, res) => {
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

        const suggestions = items
            .filter(item => item.currentStock < item.minStockLevel)
            .map(item => ({
                item,
                suggestedQuantity: item.minStockLevel * 2 - item.currentStock,
                preferredVendor: item.vendors[0]?.vendor,
                lastRate: item.vendors[0]?.lastRate,
            }));

        res.json({
            success: true,
            data: suggestions,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to fetch auto-reorder suggestions',
        });
    }
});

export default router;
