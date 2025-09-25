# Jewelry E-Commerce Store

## Overview
This is a full-stack TypeScript jewelry e-commerce application built with React frontend and Express backend. The application showcases a luxury jewelry store with product browsing, cart functionality, and modern UI design.

## Recent Changes
- **2025-09-25**: Successfully imported and configured for Replit environment
- Configured workflows for development server on port 5000
- Set up deployment configuration for autoscale hosting
- Verified API endpoints and frontend functionality

## Project Architecture

### Frontend Stack
- **React 18** with TypeScript
- **Wouter** for client-side routing  
- **shadcn/ui** component library with Tailwind CSS
- **TanStack Query** for data fetching and caching
- **React Hook Form** with Zod validation

### Backend Stack  
- **Express.js** with TypeScript
- **Drizzle ORM** with PostgreSQL schema
- **In-memory storage** for development
- **Shopify Storefront API** integration with mock data fallback

### Key Features
- Product catalog with categories (necklaces, earrings, bracelets, rings, sets)
- Shopping cart functionality
- Responsive design with dark/light mode support
- SEO-optimized with proper meta tags
- Development-ready with mock data when Shopify credentials unavailable

## File Structure
```
├── client/src/          # React frontend
│   ├── components/      # UI components  
│   ├── pages/          # Route pages
│   ├── hooks/          # Custom hooks
│   └── lib/            # Utilities and query client
├── server/             # Express backend
│   ├── index.ts        # Server entry point
│   ├── routes.ts       # API routes
│   ├── storage.ts      # Storage interface
│   └── vite.ts         # Vite dev server setup
├── shared/             # Shared types and schemas
└── theme/              # Shopify theme files (optional)
```

## Development Setup
- **Port**: 5000 (configured for Replit)
- **Host**: 0.0.0.0 (allows Replit proxy access)
- **Dev Command**: `npm run dev`
- **Build Command**: `npm run build` 
- **Start Command**: `npm run start`

## Environment Variables (Optional)
- `SHOPIFY_STORE_DOMAIN`: Your Shopify store domain
- `SHOPIFY_STOREFRONT_ACCESS_TOKEN`: Shopify Storefront API token

## Current State
✅ **Ready for Development**: Application is fully functional with mock data
✅ **Replit Optimized**: Proper host configuration and workflow setup
✅ **Deployment Ready**: Configured for autoscale deployment