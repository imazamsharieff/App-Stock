import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, requireCompany, AuthRequest } from '../middleware/auth.middleware';

const router = Router();
const prisma = new PrismaClient();

// Get user notifications
router.get('/', authenticate, async (req: AuthRequest, res) => {
    try {
        const userId = req.user!.id;
        const { companyId, isRead, page = '1', limit = '50' } = req.query;

        const where: any = { userId };

        if (companyId) {
            where.companyId = companyId;
        }

        if (isRead !== undefined) {
            where.isRead = isRead === 'true';
        }

        const skip = (parseInt(page as string) - 1) * parseInt(limit as string);
        const take = parseInt(limit as string);

        const [notifications, total, unreadCount] = await Promise.all([
            prisma.notification.findMany({
                where,
                skip,
                take,
                orderBy: { createdAt: 'desc' },
            }),
            prisma.notification.count({ where }),
            prisma.notification.count({
                where: { userId, isRead: false },
            }),
        ]);

        res.json({
            success: true,
            data: notifications,
            unreadCount,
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
            message: error.message || 'Failed to fetch notifications',
        });
    }
});

// Mark notification as read
router.put('/:id/read', authenticate, async (req: AuthRequest, res) => {
    try {
        const { id } = req.params;
        const userId = req.user!.id;

        const notification = await prisma.notification.updateMany({
            where: { id, userId },
            data: { isRead: true },
        });

        res.json({
            success: true,
            message: 'Notification marked as read',
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to mark notification as read',
        });
    }
});

// Mark all notifications as read
router.put('/read-all', authenticate, async (req: AuthRequest, res) => {
    try {
        const userId = req.user!.id;
        const { companyId } = req.body;

        const where: any = { userId, isRead: false };

        if (companyId) {
            where.companyId = companyId;
        }

        await prisma.notification.updateMany({
            where,
            data: { isRead: true },
        });

        res.json({
            success: true,
            message: 'All notifications marked as read',
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to mark notifications as read',
        });
    }
});

export default router;
