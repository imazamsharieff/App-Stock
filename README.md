# Packaging Stock Manager

A production-ready multi-company inventory and purchase order management system for managing packaging materials across multiple companies.

## Features

✅ **Multi-Company Management** - Manage multiple companies with complete data isolation  
✅ **Item Master** - Track packaging items with auto-generated codes and stock levels  
✅ **Vendor Management** - Manage vendor relationships with ratings and performance tracking  
✅ **Inventory Management** - Stock in, stock out, and adjustments with approval workflow  
✅ **Purchase Orders** - Complete PO workflow from draft to completion  
✅ **Dashboard** - Real-time statistics and activity feed  
✅ **Notifications** - Automated alerts for low stock, PO approvals, and more  
✅ **Reports** - Stock ledger, consumption, vendor performance, and forecasting  
✅ **Role-Based Access Control** - Granular permissions per module and action  
✅ **Settings** - Company-specific configurations and preferences  

## Technology Stack

### Frontend (Port 8001)
- React 18 with TypeScript
- Vite for fast development
- Tailwind CSS for styling
- React Router for navigation
- Axios for API calls
- React Hot Toast for notifications

### Backend (Port 8002)
- Node.js with Express
- TypeScript
- Prisma ORM with PostgreSQL
- JWT authentication
- Bcrypt for password hashing
- Multer for file uploads

## Prerequisites

- Node.js 18+ and npm
- PostgreSQL 14+

## Installation

### 1. Clone the repository

```bash
cd e:\App-Stock
```

### 2. Install dependencies

```bash
# Install root dependencies
npm install

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 3. Setup PostgreSQL Database

Create a PostgreSQL database:

```sql
CREATE DATABASE packaging_stock_manager;
```

### 4. Configure Environment Variables

Backend environment variables are already set in `backend/.env`:

```env
PORT=8002
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/packaging_stock_manager?schema=public"
JWT_SECRET="packaging-stock-manager-secret-key-2024"
JWT_EXPIRES_IN="7d"
NODE_ENV="development"
UPLOAD_DIR="./uploads"
```

**Update the DATABASE_URL** with your PostgreSQL credentials if different.

Frontend environment variables are already set in `frontend/.env`:

```env
VITE_API_URL=http://localhost:8002/api
```

### 5. Setup Database

```bash
cd backend

# Generate Prisma Client
npx prisma generate

# Run migrations
npx prisma migrate dev --name init

# Seed the database
npm run prisma:seed
```

### 6. Start the Application

From the root directory:

```bash
# Start both frontend and backend
npm run dev
```

Or start them separately:

```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
cd frontend
npm run dev
```

## Access the Application

- **Frontend**: http://localhost:8001
- **Backend API**: http://localhost:8002
- **Prisma Studio**: Run `npm run prisma:studio` in backend directory

## Default Login Credentials

### Global Admin
- Email: `admin@packagingstock.com`
- Password: `admin123`

### Manager User
- Email: `john@rallison.com`
- Password: `user123`

## Project Structure

```
packaging-stock-manager/
├── frontend/                 # React frontend (Port 8001)
│   ├── src/
│   │   ├── components/      # Reusable UI components
│   │   ├── contexts/        # Auth & Company contexts
│   │   ├── pages/           # Page components
│   │   ├── services/        # API service layer
│   │   └── App.tsx
│   └── package.json
├── backend/                  # Express backend (Port 8002)
│   ├── src/
│   │   ├── routes/          # API routes
│   │   ├── middleware/      # Auth middleware
│   │   └── server.ts
│   └── package.json
├── prisma/
│   ├── schema.prisma        # Database schema
│   └── seed.ts              # Seed data
└── README.md
```

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `GET /api/auth/me` - Get current user

### Companies
- `GET /api/companies` - List companies
- `POST /api/companies` - Create company
- `GET /api/companies/:id` - Get company details
- `PUT /api/companies/:id` - Update company

### Items
- `GET /api/items` - List items
- `POST /api/items` - Create item
- `GET /api/items/:id` - Get item details
- `PUT /api/items/:id` - Update item
- `DELETE /api/items/:id` - Delete item

### Vendors
- `GET /api/vendors` - List vendors
- `POST /api/vendors` - Create vendor
- `GET /api/vendors/:id` - Get vendor details
- `PUT /api/vendors/:id` - Update vendor
- `DELETE /api/vendors/:id` - Delete vendor

### Inventory
- `POST /api/inventory/stock-in` - Record stock in
- `POST /api/inventory/stock-out` - Record stock out
- `POST /api/inventory/adjustment` - Create adjustment
- `PUT /api/inventory/adjustment/:id/approve` - Approve adjustment
- `GET /api/inventory/movements` - Get movement history

### Purchase Orders
- `GET /api/purchase-orders` - List purchase orders
- `POST /api/purchase-orders` - Create purchase order
- `GET /api/purchase-orders/:id` - Get PO details
- `PUT /api/purchase-orders/:id` - Update purchase order
- `POST /api/purchase-orders/:id/submit` - Submit for approval
- `POST /api/purchase-orders/:id/approve` - Approve PO
- `POST /api/purchase-orders/:id/send` - Send to vendor
- `POST /api/purchase-orders/:id/receive` - Receive items

### Reports
- `GET /api/reports/stock-ledger` - Stock ledger report
- `GET /api/reports/consumption` - Consumption summary
- `GET /api/reports/vendor-performance` - Vendor performance
- `GET /api/reports/pending-pos` - Pending/overdue POs
- `GET /api/reports/forecast` - 90-day forecast

### Notifications
- `GET /api/notifications` - Get user notifications
- `PUT /api/notifications/:id/read` - Mark as read
- `PUT /api/notifications/read-all` - Mark all as read

## Multi-Company Architecture

The system uses row-level multi-tenancy where every company-scoped table includes a `company_id` column. All queries are automatically filtered by the active company context set in the request headers (`x-company-id`).

Users can be assigned to multiple companies with different roles. The company switcher in the navbar allows users to switch between companies, which reloads all data with the new company context.

## Role-Based Access Control

The system includes three default roles:

- **Admin**: Full access to all modules
- **Manager**: Can view, add, edit, and approve
- **User**: Can view and add only

Permissions are checked at the API level using middleware that verifies the user's role and permissions for the current company.

## Development

### Database Management

```bash
# Generate Prisma Client after schema changes
npx prisma generate

# Create a new migration
npx prisma migrate dev --name migration_name

# Reset database (WARNING: deletes all data)
npx prisma migrate reset

# Open Prisma Studio
npx prisma studio
```

### Building for Production

```bash
# Build frontend
cd frontend
npm run build

# Build backend
cd backend
npm run build
```

## License

MIT

## Support

For issues and questions, please contact the development team.
