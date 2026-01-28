import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, requireGlobalAdmin, AuthRequest } from '../middleware/auth.middleware';

const router = Router();
const prisma = new PrismaClient();

// Get all companies (global admin only)
router.get('/', authenticate, requireGlobalAdmin, async (req, res) => {
    try {
        const companies = await prisma.company.findMany({
            where: { isActive: true },
            include: {
                _count: {
                    select: {
                        userAccess: true,
                        items: true,
                        vendors: true,
                        purchaseOrders: true,
                    },
                },
            },
            orderBy: { name: 'asc' },
        });

        res.json({
            success: true,
            data: companies,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to fetch companies',
        });
    }
});

// Create company (global admin only)
router.post('/', authenticate, requireGlobalAdmin, async (req, res) => {
    try {
        const { name, code, gstNumber, address, city, state, pincode, phone, email } = req.body;

        const company = await prisma.company.create({
            data: {
                name,
                code,
                gstNumber,
                address,
                city,
                state,
                pincode,
                phone,
                email,
                settings: {
                    create: {
                        poPrefix: code,
                        poNumberFormat: '###',
                    },
                },
            },
        });

        res.status(201).json({
            success: true,
            message: 'Company created successfully',
            data: company,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to create company',
        });
    }
});

// Get company details
router.get('/:id', authenticate, async (req: AuthRequest, res) => {
    try {
        const { id } = req.params;

        const company = await prisma.company.findUnique({
            where: { id },
            include: {
                settings: true,
            },
        });

        if (!company) {
            return res.status(404).json({
                success: false,
                message: 'Company not found',
            });
        }

        res.json({
            success: true,
            data: company,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to fetch company',
        });
    }
});

// Update company
router.put('/:id', authenticate, async (req, res) => {
    try {
        const { id } = req.params;
        const { name, gstNumber, address, city, state, pincode, phone, email, logo } = req.body;

        const company = await prisma.company.update({
            where: { id },
            data: {
                name,
                gstNumber,
                address,
                city,
                state,
                pincode,
                phone,
                email,
                logo,
            },
        });

        res.json({
            success: true,
            message: 'Company updated successfully',
            data: company,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to update company',
        });
    }
});

// Delete company (global admin only)
router.delete('/:id', authenticate, requireGlobalAdmin, async (req, res) => {
    try {
        const { id } = req.params;

        await prisma.company.update({
            where: { id },
            data: { isActive: false },
        });

        res.json({
            success: true,
            message: 'Company deleted successfully',
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to delete company',
        });
    }
});

// Get company users
router.get('/:id/users', authenticate, async (req, res) => {
    try {
        const { id } = req.params;

        const users = await prisma.userCompanyAccess.findMany({
            where: {
                companyId: id,
                isActive: true,
            },
            include: {
                user: {
                    select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                        phone: true,
                        isActive: true,
                    },
                },
                role: true,
            },
        });

        res.json({
            success: true,
            data: users,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to fetch users',
        });
    }
});

// Add user to company (global admin only)
router.post('/:id/users', authenticate, requireGlobalAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { userId, roleId } = req.body;

        const access = await prisma.userCompanyAccess.create({
            data: {
                userId,
                companyId: id,
                roleId,
            },
            include: {
                user: {
                    select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                    },
                },
                role: true,
            },
        });

        res.status(201).json({
            success: true,
            message: 'User added to company successfully',
            data: access,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to add user to company',
        });
    }
});

export default router;
