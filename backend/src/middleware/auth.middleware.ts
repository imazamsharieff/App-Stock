import jwt from 'jsonwebtoken';
import { Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export interface AuthRequest extends Request {
    user?: {
        id: string;
        email: string;
        isGlobalAdmin: boolean;
    };
    companyId?: string;
}

export const authenticate = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        const token = req.headers.authorization?.replace('Bearer ', '');

        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'Authentication required',
            });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET!) as {
            id: string;
            email: string;
            isGlobalAdmin: boolean;
        };

        const user = await prisma.user.findUnique({
            where: { id: decoded.id },
            select: {
                id: true,
                email: true,
                isGlobalAdmin: true,
                isActive: true,
            },
        });

        if (!user || !user.isActive) {
            return res.status(401).json({
                success: false,
                message: 'Invalid or inactive user',
            });
        }

        req.user = {
            id: user.id,
            email: user.email,
            isGlobalAdmin: user.isGlobalAdmin,
        };

        // Extract company ID from headers (for multi-company context)
        const companyId = req.headers['x-company-id'] as string;
        if (companyId) {
            req.companyId = companyId;
        }

        next();
    } catch (error) {
        return res.status(401).json({
            success: false,
            message: 'Invalid token',
        });
    }
};

export const requireCompany = (
    req: AuthRequest,
    res: Response,
    next: NextFunction
) => {
    if (!req.companyId) {
        return res.status(400).json({
            success: false,
            message: 'Company context required',
        });
    }
    next();
};

export const requireGlobalAdmin = (
    req: AuthRequest,
    res: Response,
    next: NextFunction
) => {
    if (!req.user?.isGlobalAdmin) {
        return res.status(403).json({
            success: false,
            message: 'Global admin access required',
        });
    }
    next();
};

export const checkPermission = (module: string, action: string) => {
    return async (req: AuthRequest, res: Response, next: NextFunction) => {
        try {
            if (req.user?.isGlobalAdmin) {
                return next();
            }

            if (!req.companyId) {
                return res.status(400).json({
                    success: false,
                    message: 'Company context required',
                });
            }

            const userAccess = await prisma.userCompanyAccess.findFirst({
                where: {
                    userId: req.user!.id,
                    companyId: req.companyId,
                    isActive: true,
                },
                include: {
                    role: {
                        include: {
                            permissions: {
                                include: {
                                    permission: true,
                                },
                            },
                        },
                    },
                },
            });

            if (!userAccess) {
                return res.status(403).json({
                    success: false,
                    message: 'No access to this company',
                });
            }

            const hasPermission = userAccess.role.permissions.some(
                (rp) => rp.permission.module === module && rp.permission.action === action
            );

            if (!hasPermission) {
                return res.status(403).json({
                    success: false,
                    message: `Permission denied: ${module}.${action}`,
                });
            }

            next();
        } catch (error) {
            return res.status(500).json({
                success: false,
                message: 'Error checking permissions',
            });
        }
    };
};
