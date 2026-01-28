import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
    console.log('Starting seed...');

    // Create Permissions
    const permissions = [
        // Items
        { name: 'items.view', description: 'View items', module: 'items', action: 'view' },
        { name: 'items.add', description: 'Add items', module: 'items', action: 'add' },
        { name: 'items.edit', description: 'Edit items', module: 'items', action: 'edit' },
        { name: 'items.delete', description: 'Delete items', module: 'items', action: 'delete' },

        // Vendors
        { name: 'vendors.view', description: 'View vendors', module: 'vendors', action: 'view' },
        { name: 'vendors.add', description: 'Add vendors', module: 'vendors', action: 'add' },
        { name: 'vendors.edit', description: 'Edit vendors', module: 'vendors', action: 'edit' },
        { name: 'vendors.delete', description: 'Delete vendors', module: 'vendors', action: 'delete' },

        // Inventory
        { name: 'inventory.view', description: 'View inventory', module: 'inventory', action: 'view' },
        { name: 'inventory.add', description: 'Add inventory', module: 'inventory', action: 'add' },
        { name: 'inventory.edit', description: 'Edit inventory', module: 'inventory', action: 'edit' },
        { name: 'inventory.approve', description: 'Approve adjustments', module: 'inventory', action: 'approve' },

        // Purchase Orders
        { name: 'purchase_orders.view', description: 'View POs', module: 'purchase_orders', action: 'view' },
        { name: 'purchase_orders.add', description: 'Add POs', module: 'purchase_orders', action: 'add' },
        { name: 'purchase_orders.edit', description: 'Edit POs', module: 'purchase_orders', action: 'edit' },
        { name: 'purchase_orders.delete', description: 'Delete POs', module: 'purchase_orders', action: 'delete' },
        { name: 'purchase_orders.approve', description: 'Approve POs', module: 'purchase_orders', action: 'approve' },
        { name: 'purchase_orders.export', description: 'Export POs', module: 'purchase_orders', action: 'export' },

        // Reports
        { name: 'reports.view', description: 'View reports', module: 'reports', action: 'view' },
        { name: 'reports.export', description: 'Export reports', module: 'reports', action: 'export' },

        // Settings
        { name: 'settings.view', description: 'View settings', module: 'settings', action: 'view' },
        { name: 'settings.edit', description: 'Edit settings', module: 'settings', action: 'edit' },
    ];

    for (const perm of permissions) {
        await prisma.permission.upsert({
            where: { name: perm.name },
            update: {},
            create: perm,
        });
    }

    console.log('Permissions created');

    // Create Roles
    const adminRole = await prisma.role.upsert({
        where: { name: 'Admin' },
        update: {},
        create: {
            name: 'Admin',
            description: 'Full access to all modules',
        },
    });

    const managerRole = await prisma.role.upsert({
        where: { name: 'Manager' },
        update: {},
        create: {
            name: 'Manager',
            description: 'Can view, add, edit, and approve',
        },
    });

    const userRole = await prisma.role.upsert({
        where: { name: 'User' },
        update: {},
        create: {
            name: 'User',
            description: 'Can view and add only',
        },
    });

    console.log('Roles created');

    // Assign all permissions to Admin role
    const allPermissions = await prisma.permission.findMany();
    for (const perm of allPermissions) {
        await prisma.rolePermission.upsert({
            where: {
                roleId_permissionId: {
                    roleId: adminRole.id,
                    permissionId: perm.id,
                },
            },
            update: {},
            create: {
                roleId: adminRole.id,
                permissionId: perm.id,
            },
        });
    }

    // Assign view and add permissions to Manager role
    const managerPermissions = allPermissions.filter(p =>
        p.action === 'view' || p.action === 'add' || p.action === 'edit' || p.action === 'approve'
    );
    for (const perm of managerPermissions) {
        await prisma.rolePermission.upsert({
            where: {
                roleId_permissionId: {
                    roleId: managerRole.id,
                    permissionId: perm.id,
                },
            },
            update: {},
            create: {
                roleId: managerRole.id,
                permissionId: perm.id,
            },
        });
    }

    // Assign view and add permissions to User role
    const userPermissions = allPermissions.filter(p =>
        p.action === 'view' || p.action === 'add'
    );
    for (const perm of userPermissions) {
        await prisma.rolePermission.upsert({
            where: {
                roleId_permissionId: {
                    roleId: userRole.id,
                    permissionId: perm.id,
                },
            },
            update: {},
            create: {
                roleId: userRole.id,
                permissionId: perm.id,
            },
        });
    }

    console.log('Role permissions assigned');

    // Create Global Admin User
    const hashedPassword = await bcrypt.hash('admin123', 10);
    const adminUser = await prisma.user.upsert({
        where: { email: 'admin@packagingstock.com' },
        update: {},
        create: {
            email: 'admin@packagingstock.com',
            password: hashedPassword,
            firstName: 'Global',
            lastName: 'Admin',
            phone: '+91 9876543210',
            isGlobalAdmin: true,
        },
    });

    console.log('Global admin user created');

    // Create Sample Companies
    const company1 = await prisma.company.upsert({
        where: { code: 'RAL' },
        update: {},
        create: {
            name: 'Rallison Packaging Pvt Ltd',
            code: 'RAL',
            gstNumber: '27AABCR1234F1Z5',
            address: '123 Industrial Area, Phase 1',
            city: 'Mumbai',
            state: 'Maharashtra',
            pincode: '400001',
            phone: '+91 22 12345678',
            email: 'info@rallison.com',
        },
    });

    const company2 = await prisma.company.upsert({
        where: { code: 'PKG' },
        update: {},
        create: {
            name: 'Package Solutions India',
            code: 'PKG',
            gstNumber: '29AABCP5678G1Z9',
            address: '456 Export Zone',
            city: 'Bangalore',
            state: 'Karnataka',
            pincode: '560001',
            phone: '+91 80 87654321',
            email: 'contact@packagesolutions.in',
        },
    });

    console.log('Companies created');

    // Create Company Settings
    await prisma.companySettings.upsert({
        where: { companyId: company1.id },
        update: {},
        create: {
            companyId: company1.id,
            poPrefix: 'RAL',
            poNumberFormat: '2025-###',
            lowStockAlert: true,
            autoReorder: false,
        },
    });

    await prisma.companySettings.upsert({
        where: { companyId: company2.id },
        update: {},
        create: {
            companyId: company2.id,
            poPrefix: 'PKG',
            poNumberFormat: 'PO-###',
            lowStockAlert: true,
            autoReorder: true,
        },
    });

    console.log('Company settings created');

    // Assign admin user to companies
    await prisma.userCompanyAccess.upsert({
        where: {
            userId_companyId: {
                userId: adminUser.id,
                companyId: company1.id,
            },
        },
        update: {},
        create: {
            userId: adminUser.id,
            companyId: company1.id,
            roleId: adminRole.id,
        },
    });

    await prisma.userCompanyAccess.upsert({
        where: {
            userId_companyId: {
                userId: adminUser.id,
                companyId: company2.id,
            },
        },
        update: {},
        create: {
            userId: adminUser.id,
            companyId: company2.id,
            roleId: adminRole.id,
        },
    });

    console.log('User company access created');

    // Create sample users
    const user1Password = await bcrypt.hash('user123', 10);
    const user1 = await prisma.user.upsert({
        where: { email: 'john@rallison.com' },
        update: {},
        create: {
            email: 'john@rallison.com',
            password: user1Password,
            firstName: 'John',
            lastName: 'Doe',
            phone: '+91 9876543211',
        },
    });

    await prisma.userCompanyAccess.upsert({
        where: {
            userId_companyId: {
                userId: user1.id,
                companyId: company1.id,
            },
        },
        update: {},
        create: {
            userId: user1.id,
            companyId: company1.id,
            roleId: managerRole.id,
        },
    });

    console.log('Sample users created');

    // Create sample vendors for company 1
    const vendor1 = await prisma.vendor.create({
        data: {
            companyId: company1.id,
            name: 'Supreme Cartons Ltd',
            gstNumber: '27AABCS1234F1Z5',
            contactName: 'Rajesh Kumar',
            contactNumber: '+91 9876543212',
            email: 'rajesh@supremecartons.com',
            paymentTerms: '30 days',
            leadTimeDays: 15,
            rating: 4.5,
            address: '789 Industrial Estate, Thane',
        },
    });

    const vendor2 = await prisma.vendor.create({
        data: {
            companyId: company1.id,
            name: 'Label Masters India',
            gstNumber: '27AABCL5678G1Z9',
            contactName: 'Priya Sharma',
            contactNumber: '+91 9876543213',
            email: 'priya@labelmasters.in',
            paymentTerms: '45 days',
            leadTimeDays: 10,
            rating: 4.8,
            address: '321 Print Zone, Navi Mumbai',
        },
    });

    console.log('Vendors created');

    // Create sample items for company 1
    const item1 = await prisma.item.create({
        data: {
            companyId: company1.id,
            itemCode: 'RAL-CTN-001',
            name: '5-Ply Corrugated Carton - 12x10x8',
            category: 'Carton',
            unitOfMeasure: 'Nos',
            minStockLevel: 500,
            currentStock: 1200,
            notes: 'Standard shipping carton',
        },
    });

    const item2 = await prisma.item.create({
        data: {
            companyId: company1.id,
            itemCode: 'RAL-LBL-001',
            name: 'Product Label - 4x3 inch',
            category: 'Label',
            unitOfMeasure: 'Roll',
            minStockLevel: 100,
            currentStock: 45,
            notes: 'Barcode label for products',
        },
    });

    const item3 = await prisma.item.create({
        data: {
            companyId: company1.id,
            itemCode: 'RAL-STK-001',
            name: 'Warning Sticker - Fragile',
            category: 'Sticker',
            unitOfMeasure: 'Nos',
            minStockLevel: 1000,
            currentStock: 2500,
            notes: 'Red fragile sticker',
        },
    });

    console.log('Items created');

    // Link items to vendors
    await prisma.itemVendor.create({
        data: {
            itemId: item1.id,
            vendorId: vendor1.id,
            lastRate: 25.50,
        },
    });

    await prisma.itemVendor.create({
        data: {
            itemId: item2.id,
            vendorId: vendor2.id,
            lastRate: 150.00,
        },
    });

    await prisma.itemVendor.create({
        data: {
            itemId: item3.id,
            vendorId: vendor2.id,
            lastRate: 2.50,
        },
    });

    console.log('Item-vendor mappings created');

    // Create sample purchase order
    const po1 = await prisma.purchaseOrder.create({
        data: {
            companyId: company1.id,
            poNumber: 'RAL-2025-001',
            vendorId: vendor1.id,
            status: 'APPROVED',
            expectedDeliveryDate: new Date('2025-12-10'),
            totalAmount: 12750,
            gstAmount: 2295,
            grandTotal: 15045,
            notes: 'Urgent requirement for December production',
            createdById: adminUser.id,
            approvedById: adminUser.id,
            approvedAt: new Date(),
            items: {
                create: [
                    {
                        itemId: item1.id,
                        quantity: 500,
                        rate: 25.50,
                        gstPercent: 18,
                        gstAmount: 2295,
                        totalAmount: 15045,
                        receivedQty: 0,
                    },
                ],
            },
            timeline: {
                create: [
                    {
                        status: 'DRAFT',
                        notes: 'PO created',
                    },
                    {
                        status: 'APPROVED',
                        notes: 'Approved by admin',
                    },
                ],
            },
        },
    });

    console.log('Purchase orders created');

    // Create low stock notification
    await prisma.notification.create({
        data: {
            companyId: company1.id,
            userId: adminUser.id,
            type: 'LOW_STOCK',
            title: 'Low Stock Alert',
            message: `Item "${item2.name}" is below minimum stock level`,
            metadata: JSON.stringify({
                itemId: item2.id,
                currentStock: item2.currentStock,
                minStockLevel: item2.minStockLevel,
            }),
        },
    });

    console.log('Notifications created');

    console.log('Seed completed successfully!');
    console.log('\n=== Login Credentials ===');
    console.log('Email: admin@packagingstock.com');
    console.log('Password: admin123');
    console.log('\nEmail: john@rallison.com');
    console.log('Password: user123');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });

