import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, requireCompany, requireGlobalAdmin, AuthRequest } from '../middleware/auth.middleware';

const router = Router();
const prisma = new PrismaClient();

// Get company settings
router.get('/company/:companyId', authenticate, async (req: AuthRequest, res) => {
    try {
        const { companyId } = req.params;

        const settings = await prisma.companySettings.findUnique({
            where: { companyId },
            include: {
                company: true,
            },
        });

        if (!settings) {
            return res.status(404).json({
                success: false,
                message: 'Settings not found',
            });
        }

        res.json({
            success: true,
            data: settings,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to fetch settings',
        });
    }
});

// Update company settings
router.put('/company/:companyId', authenticate, async (req: AuthRequest, res) => {
    try {
        const { companyId } = req.params;
        const { poPrefix, poNumberFormat, lowStockAlert, autoReorder, settings: additionalSettings } = req.body;

        const settings = await prisma.companySettings.update({
            where: { companyId },
            data: {
                poPrefix,
                poNumberFormat,
                lowStockAlert,
                autoReorder,
                settings: additionalSettings,
            },
        });

        res.json({
            success: true,
            message: 'Settings updated successfully',
            data: settings,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to update settings',
        });
    }
});

// Get all roles (global admin only)
router.get('/roles', authenticate, requireGlobalAdmin, async (req, res) => {
    try {
        const roles = await prisma.role.findMany({
            include: {
                permissions: {
                    include: {
                        permission: true,
                    },
                },
            },
        });

        res.json({
            success: true,
            data: roles,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to fetch roles',
        });
    }
});

// Create role (global admin only)
router.post('/roles', authenticate, requireGlobalAdmin, async (req, res) => {
    try {
        const { name, description, permissionIds } = req.body;

        const role = await prisma.role.create({
            data: {
                name,
                description,
                permissions: permissionIds ? {
                    create: permissionIds.map((permissionId: string) => ({
                        permissionId,
                    })),
                } : undefined,
            },
            include: {
                permissions: {
                    include: {
                        permission: true,
                    },
                },
            },
        });

        res.status(201).json({
            success: true,
            message: 'Role created successfully',
            data: role,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to create role',
        });
    }
});

// Update role (global admin only)
router.put('/roles/:id', authenticate, requireGlobalAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { name, description, permissionIds } = req.body;

        // Delete existing permissions
        await prisma.rolePermission.deleteMany({
            where: { roleId: id },
        });

        const role = await prisma.role.update({
            where: { id },
            data: {
                name,
                description,
                permissions: permissionIds ? {
                    create: permissionIds.map((permissionId: string) => ({
                        permissionId,
                    })),
                } : undefined,
            },
            include: {
                permissions: {
                    include: {
                        permission: true,
                    },
                },
            },
        });

        res.json({
            success: true,
            message: 'Role updated successfully',
            data: role,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to update role',
        });
    }
});

// Get all permissions (global admin only)
router.get('/permissions', authenticate, requireGlobalAdmin, async (req, res) => {
    try {
        const permissions = await prisma.permission.findMany({
            orderBy: [{ module: 'asc' }, { action: 'asc' }],
        });

        res.json({
            success: true,
            data: permissions,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to fetch permissions',
        });
    }
});

export default router;
