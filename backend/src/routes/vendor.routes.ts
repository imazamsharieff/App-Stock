import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import multer from 'multer';
import path from 'path';
import { authenticate, requireCompany, checkPermission, AuthRequest } from '../middleware/auth.middleware';

const router = Router();
const prisma = new PrismaClient();

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, process.env.UPLOAD_DIR || './uploads');
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, 'vendor-' + uniqueSuffix + path.extname(file.originalname));
    },
});

const upload = multer({ storage });

// Get all vendors
router.get('/', authenticate, requireCompany, checkPermission('vendors', 'view'), async (req: AuthRequest, res) => {
    try {
        const companyId = req.companyId!;
        const { search, page = '1', limit = '20' } = req.query;

        const where: any = {
            companyId,
            isActive: true,
        };

        if (search) {
            where.OR = [
                { name: { contains: search as string, mode: 'insensitive' } },
                { gstNumber: { contains: search as string, mode: 'insensitive' } },
            ];
        }

        const skip = (parseInt(page as string) - 1) * parseInt(limit as string);
        const take = parseInt(limit as string);

        const [vendors, total] = await Promise.all([
            prisma.vendor.findMany({
                where,
                include: {
                    items: {
                        include: {
                            item: true,
                        },
                    },
                    attachments: true,
                    _count: {
                        select: {
                            purchaseOrders: true,
                        },
                    },
                },
                skip,
                take,
                orderBy: { name: 'asc' },
            }),
            prisma.vendor.count({ where }),
        ]);

        res.json({
            success: true,
            data: vendors,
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
            message: error.message || 'Failed to fetch vendors',
        });
    }
});

// Create vendor
router.post('/', authenticate, requireCompany, checkPermission('vendors', 'add'), async (req: AuthRequest, res) => {
    try {
        const companyId = req.companyId!;
        const { name, gstNumber, contactName, contactNumber, email, paymentTerms, leadTimeDays, rating, address, notes } = req.body;

        const vendor = await prisma.vendor.create({
            data: {
                companyId,
                name,
                gstNumber,
                contactName,
                contactNumber,
                email,
                paymentTerms,
                leadTimeDays: leadTimeDays ? parseInt(leadTimeDays) : null,
                rating: rating ? parseFloat(rating) : null,
                address,
                notes,
            },
        });

        res.status(201).json({
            success: true,
            message: 'Vendor created successfully',
            data: vendor,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to create vendor',
        });
    }
});

// Get vendor by ID
router.get('/:id', authenticate, requireCompany, checkPermission('vendors', 'view'), async (req: AuthRequest, res) => {
    try {
        const { id } = req.params;
        const companyId = req.companyId!;

        const vendor = await prisma.vendor.findFirst({
            where: { id, companyId },
            include: {
                items: {
                    include: {
                        item: true,
                    },
                },
                attachments: true,
                purchaseOrders: {
                    take: 10,
                    orderBy: { createdAt: 'desc' },
                },
            },
        });

        if (!vendor) {
            return res.status(404).json({
                success: false,
                message: 'Vendor not found',
            });
        }

        res.json({
            success: true,
            data: vendor,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to fetch vendor',
        });
    }
});

// Update vendor
router.put('/:id', authenticate, requireCompany, checkPermission('vendors', 'edit'), async (req: AuthRequest, res) => {
    try {
        const { id } = req.params;
        const { name, gstNumber, contactName, contactNumber, email, paymentTerms, leadTimeDays, rating, address, notes } = req.body;

        const vendor = await prisma.vendor.update({
            where: { id },
            data: {
                name,
                gstNumber,
                contactName,
                contactNumber,
                email,
                paymentTerms,
                leadTimeDays: leadTimeDays ? parseInt(leadTimeDays) : null,
                rating: rating ? parseFloat(rating) : null,
                address,
                notes,
            },
        });

        res.json({
            success: true,
            message: 'Vendor updated successfully',
            data: vendor,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to update vendor',
        });
    }
});

// Delete vendor
router.delete('/:id', authenticate, requireCompany, checkPermission('vendors', 'delete'), async (req: AuthRequest, res) => {
    try {
        const { id } = req.params;

        await prisma.vendor.update({
            where: { id },
            data: { isActive: false },
        });

        res.json({
            success: true,
            message: 'Vendor deleted successfully',
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to delete vendor',
        });
    }
});

// Upload vendor attachment
router.post('/:id/upload', authenticate, requireCompany, checkPermission('vendors', 'edit'), upload.single('file'), async (req: AuthRequest, res) => {
    try {
        const { id } = req.params;
        const { fileType } = req.body;

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'No file uploaded',
            });
        }

        const attachment = await prisma.vendorAttachment.create({
            data: {
                vendorId: id,
                fileName: req.file.originalname,
                fileType: fileType || 'other',
                filePath: req.file.path,
                fileSize: req.file.size,
            },
        });

        res.status(201).json({
            success: true,
            message: 'File uploaded successfully',
            data: attachment,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to upload file',
        });
    }
});

export default router;
