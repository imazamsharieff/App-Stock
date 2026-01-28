import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { authenticate, AuthRequest } from '../middleware/auth.middleware';

const router = Router();
const prisma = new PrismaClient();

// Register
router.post('/register', async (req, res) => {
    try {
        const { email, password, firstName, lastName, phone } = req.body;

        // Check if user exists
        const existingUser = await prisma.user.findUnique({
            where: { email },
        });

        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: 'User already exists',
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create user
        const user = await prisma.user.create({
            data: {
                email,
                password: hashedPassword,
                firstName,
                lastName,
                phone,
            },
            select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                phone: true,
                isGlobalAdmin: true,
            },
        });

        res.status(201).json({
            success: true,
            message: 'User registered successfully',
            data: user,
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Registration failed',
        });
    }
});

// Login
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        // Find user
        const user = await prisma.user.findUnique({
            where: { email },
            include: {
                companyAccess: {
                    where: { isActive: true },
                    include: {
                        company: true,
                        role: true,
                    },
                },
            },
        });

        if (!user || !user.isActive) {
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials',
            });
        }

        // Verify password
        const isValidPassword = await bcrypt.compare(password, user.password);

        if (!isValidPassword) {
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials',
            });
        }

        // Generate JWT token
        const token = jwt.sign(
            {
                id: user.id,
                email: user.email,
                isGlobalAdmin: user.isGlobalAdmin,
            },
            process.env.JWT_SECRET!,
            { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
        );

        res.json({
            success: true,
            message: 'Login successful',
            data: {
                token,
                user: {
                    id: user.id,
                    email: user.email,
                    firstName: user.firstName,
                    lastName: user.lastName,
                    phone: user.phone,
                    isGlobalAdmin: user.isGlobalAdmin,
                },
                companies: user.companyAccess.map((access) => ({
                    id: access.company.id,
                    name: access.company.name,
                    code: access.company.code,
                    role: access.role.name,
                })),
            },
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Login failed',
        });
    }
});

// Get current user
router.get('/me', authenticate, async (req: AuthRequest, res) => {
    try {
        const user = await prisma.user.findUnique({
            where: { id: req.user!.id },
            select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                phone: true,
                isGlobalAdmin: true,
                companyAccess: {
                    where: { isActive: true },
                    include: {
                        company: true,
                        role: true,
                    },
                },
            },
        });

        res.json({
            success: true,
            data: {
                user: {
                    id: user!.id,
                    email: user!.email,
                    firstName: user!.firstName,
                    lastName: user!.lastName,
                    phone: user!.phone,
                    isGlobalAdmin: user!.isGlobalAdmin,
                },
                companies: user!.companyAccess.map((access) => ({
                    id: access.company.id,
                    name: access.company.name,
                    code: access.company.code,
                    role: access.role.name,
                })),
            },
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to get user',
        });
    }
});

// Refresh token
router.post('/refresh', authenticate, async (req: AuthRequest, res) => {
    try {
        const token = jwt.sign(
            {
                id: req.user!.id,
                email: req.user!.email,
                isGlobalAdmin: req.user!.isGlobalAdmin,
            },
            process.env.JWT_SECRET!,
            { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
        );

        res.json({
            success: true,
            data: { token },
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message || 'Token refresh failed',
        });
    }
});

export default router;
