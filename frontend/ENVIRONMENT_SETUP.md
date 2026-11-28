# Frontend - Environment Setup

## Quick Start

```bash
# Create local environment file
cp .env.example .env.local

# Edit with your values
nano .env.local

# Run development server
npm run dev
```

## Required Variables

### Development (Local Backend)
```env
VITE_API_URL=http://localhost:8080/api/v1
VITE_ENV=development
VITE_ENABLE_DEBUG=true
```

### Production
```env
VITE_API_URL=https://kukufiti-backend.onrender.com/api/v1
VITE_ENV=production
VITE_ENABLE_DEBUG=false
```

## Running Frontend

```bash
# Development (loads .env.local)
npm run dev

# Production build
npm run build

# Preview production build
npm run preview
```

## Important Notes

- **Never commit `.env` files** - Only `.env.example` is in version control
- **VITE_API_URL must match backend URL** - Frontend needs to reach backend
- **Vite prefixes are required** - Use `VITE_` prefix for environment variables
- Development and production may use different backend URLs

## Troubleshooting

### "Cannot reach backend"
1. Check `VITE_API_URL` is correct and backend is running
2. Verify backend is accessible: `curl $VITE_API_URL/health`
3. Check for CORS errors in browser console

### "Build fails with environment variables"
1. Ensure `VITE_` prefix is used for all variables
2. Variables must be set before `npm run build`
3. Use `.env.production` for production-specific values

### Frontend starts but shows "Connection Error"
1. Verify backend is running
2. Check `VITE_API_URL` in network tab of browser DevTools
3. Ensure CORS is properly configured on backend
