# PREDIXT Installation Guide

Complete installation guide for the PREDIXT Sports Prediction Market Platform MVP.

## Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js**: Version 18.x or higher
- **npm**: Version 9.x or higher
- **PostgreSQL**: Version 14 or higher
- **Git**: For cloning the repository

### Check Your Versions

```bash
node --version  # Should be v18.x or higher
npm --version   # Should be 9.x or higher
psql --version  # Should be 14.x or higher
```

## Quick Start (Recommended)

### Option 1: Using Docker (Easiest)

If you have Docker installed, this is the fastest way to get started:

```bash
# Clone the repository
git clone https://github.com/yourusername/predixt.git
cd predixt

# Start all services with Docker Compose
docker-compose up

# In a new terminal, set up the database
docker-compose exec backend npm run db:setup

# Seed with sample data
docker-compose exec backend npm run seed
```

Access the application:
- Frontend: http://localhost:3000
- Backend API: http://localhost:4000
- Database: localhost:5432

### Option 2: Manual Installation

#### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/predixt.git
cd predixt
```

#### 2. Install Dependencies

```bash
# Install root dependencies
npm install

# Install backend dependencies
cd backend
npm install
cd ..

# Install frontend dependencies
cd frontend
npm install
cd ..

# Install shared dependencies
cd shared
npm install
cd ..
```

#### 3. Set Up PostgreSQL Database

```bash
# Start PostgreSQL service (if not already running)
# On macOS with Homebrew:
brew services start postgresql@14

# On Ubuntu/Debian:
sudo systemctl start postgresql

# On Windows:
# Start PostgreSQL from Services or pg_ctl
```

Create database and user:

```bash
# Connect to PostgreSQL
psql -U postgres

# In psql:
CREATE USER predixt WITH PASSWORD 'predixt';
CREATE DATABASE predixt OWNER predixt;
GRANT ALL PRIVILEGES ON DATABASE predixt TO predixt;
\q
```

#### 4. Configure Environment Variables

```bash
# Create .env file from example
cp env.example .env

# Edit .env with your settings (if different from defaults)
# The defaults should work for local development
```

#### 5. Set Up Database Schema

```bash
cd backend
npm run db:setup
```

This will:
- Create all necessary tables
- Set up indexes
- Create views and triggers

#### 6. Seed Sample Data (Optional)

```bash
npm run seed
```

This creates:
- 3 demo user accounts
- Initial wallet balances ($10,000 each)
- 3 sample markets (NBA, NFL, Premier League)

**Demo Accounts:**
- Email: `alice@example.com` | Password: `password123`
- Email: `bob@example.com` | Password: `password123`
- Email: `carol@example.com` | Password: `password123`

#### 7. Start the Development Servers

```bash
# From the root directory, start both backend and frontend:
npm run dev

# OR start them separately:

# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
cd frontend
npm run dev
```

#### 8. Access the Application

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:4000
- **Health Check**: http://localhost:4000/health
- **WebSocket**: ws://localhost:4000/ws

## Detailed Setup

### Database Configuration

If you need custom database settings, update your `.env` file:

```env
DATABASE_URL=postgresql://username:password@host:port/database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=predixt
DB_USER=predixt
DB_PASSWORD=predixt
```

### Backend Configuration

Additional backend settings in `.env`:

```env
# Server
PORT=4000
NODE_ENV=development

# JWT Authentication
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRES_IN=24h

# CORS
CORS_ORIGIN=http://localhost:3000

# Trading
TRADING_FEE_RATE=0.02
MIN_ORDER_SIZE=1
MAX_ORDER_SIZE=100000
MIN_PRICE=0.01
MAX_PRICE=0.99
```

### Frontend Configuration

Frontend environment variables:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_PUBLIC_WS_URL=ws://localhost:4000
```

## Testing the Installation

### 1. Test Backend API

```bash
# Health check
curl http://localhost:4000/health

# Get markets
curl http://localhost:4000/api/markets

# Should return JSON with status and markets
```

### 2. Test Frontend

1. Open http://localhost:3000 in your browser
2. You should see the PREDIXT homepage
3. Click on "Markets" to see active markets
4. Click "Login" and use a demo account

### 3. Test Trading Flow

1. **Login**: Use `alice@example.com` / `password123`
2. **Navigate**: Go to Markets and select a market
3. **View Order Book**: You should see the order book (may be empty)
4. **Place Order**: Try placing a buy or sell order
5. **Check Balance**: Your balance should update after trades

### 4. Test WebSocket Connection

Open browser console on a market page:
- You should see "WebSocket connected" in console
- Place an order and watch real-time updates

## Common Issues & Troubleshooting

### Issue: "Port 4000 already in use"

```bash
# Find and kill the process
# On macOS/Linux:
lsof -ti:4000 | xargs kill -9

# On Windows:
netstat -ano | findstr :4000
taskkill /PID <PID> /F
```

### Issue: "Cannot connect to database"

```bash
# Check PostgreSQL is running
# On macOS:
brew services list | grep postgresql

# On Ubuntu:
sudo systemctl status postgresql

# Test connection
psql -U predixt -d predixt -h localhost

# If connection fails, check:
# 1. PostgreSQL is running
# 2. Database and user exist
# 3. pg_hba.conf allows local connections
```

### Issue: "Module not found" errors

```bash
# Clear node_modules and reinstall
rm -rf node_modules package-lock.json
rm -rf backend/node_modules backend/package-lock.json
rm -rf frontend/node_modules frontend/package-lock.json
rm -rf shared/node_modules shared/package-lock.json

npm install
```

### Issue: "Database schema errors"

```bash
# Drop and recreate database
psql -U postgres
DROP DATABASE predixt;
CREATE DATABASE predixt OWNER predixt;
\q

# Re-run setup
cd backend
npm run db:setup
npm run seed
```

### Issue: Frontend shows "API Error"

1. Check backend is running on port 4000
2. Check CORS settings in backend
3. Verify `NEXT_PUBLIC_API_URL` in frontend `.env`
4. Check browser console for detailed error messages

## Development Workflow

### Running Tests

```bash
# Run all tests
npm test

# Backend tests only
cd backend && npm test

# Frontend tests only
cd frontend && npm test

# With coverage
npm run test:coverage
```

### Linting

```bash
# Lint all code
npm run lint

# Backend only
cd backend && npm run lint

# Frontend only
cd frontend && npm run lint
```

### Type Checking

```bash
# Type check all
npm run typecheck

# Backend only
cd backend && npm run typecheck

# Frontend only
cd frontend && npm run typecheck
```

### Building for Production

```bash
# Build all packages
npm run build

# Start production server
npm start
```

## Database Management

### Reset Database

```bash
cd backend

# Drop all tables
psql -U predixt -d predixt -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"

# Recreate schema
npm run db:setup

# Reseed data
npm run seed
```

### Backup Database

```bash
# Backup to file
pg_dump -U predixt predixt > backup.sql

# Restore from file
psql -U predixt predixt < backup.sql
```

### View Database

```bash
# Connect to database
psql -U predixt -d predixt

# Useful commands:
\dt              # List tables
\d+ users        # Describe users table
\dv              # List views
SELECT * FROM markets WHERE status = 'OPEN';
SELECT * FROM active_markets;
```

## Production Deployment

### Environment Variables for Production

**Critical**: Change these in production:

```env
NODE_ENV=production
JWT_SECRET=<generate-strong-random-secret>
DATABASE_URL=<production-database-url>
CORS_ORIGIN=https://your-domain.com
```

### Generate Secure JWT Secret

```bash
# Generate random secret
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### Build and Deploy

```bash
# Build optimized production bundles
npm run build

# Start production server
NODE_ENV=production npm start
```

### Recommended Production Setup

- **Database**: Managed PostgreSQL (AWS RDS, DigitalOcean, etc.)
- **Backend**: Deploy to cloud platform (Heroku, Railway, Render)
- **Frontend**: Deploy to Vercel or Netlify
- **Monitoring**: Set up error tracking (Sentry) and logging
- **SSL**: Enable HTTPS for all connections

## Additional Resources

- **API Documentation**: See README.md
- **Architecture**: See docs/ARCHITECTURE.md
- **Business Plan**: See PREDIXT_Business_Plan.txt

## Getting Help

If you encounter issues not covered here:

1. Check the [GitHub Issues](https://github.com/yourusername/predixt/issues)
2. Review error logs in terminal
3. Check browser console for frontend errors
4. Verify all prerequisites are installed correctly

## Next Steps

Once installed:

1. **Explore the Platform**: Try creating trades, viewing order books
2. **Read Documentation**: Understanding the architecture
3. **Customize**: Modify markets, add features
4. **Deploy**: Follow production deployment guide

---

**Welcome to PREDIXT!** You're now ready to build the future of sports prediction markets. 🚀

