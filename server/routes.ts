import express, { type Express } from "express";
import { createServer, type Server } from "http";
import fetch from 'node-fetch';

const STORE = process.env.SHOPIFY_STORE_DOMAIN; // e.g. your-store.myshopify.com
const TOKEN = process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN; // optional

async function storefrontQuery(query: string) {
  if (!STORE || !TOKEN) throw new Error('Set SHOPIFY_STORE_DOMAIN and SHOPIFY_STOREFRONT_ACCESS_TOKEN in env');
  const res = await fetch(`https://${STORE}/api/2024-10/graphql.json`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Shopify-Storefront-Access-Token': TOKEN },
    body: JSON.stringify({ query })
  });
  return res.json();
}

// CART proxy endpoints using Shopify AJAX API via storefront (non-auth). These endpoints assume theme/cart usage; we implement a minimal cart stored server-side for dev fallback.
interface CartItem {
  variantId: string;
  quantity: number;
}

interface Cart {
  items: CartItem[];
  note?: string;
  discountCode?: string;
}

let DEV_CART: Cart = { items: [] };

export async function registerRoutes(app: Express): Promise<Server> {
  // GET /api/collections
  app.get('/api/collections', async (req, res) => {
    try {
      const q = `{
        collections(first:20) { edges { node { id handle title } } }
      }`;
      const data = await storefrontQuery(q);
      res.json(data.data.collections.edges.map((e: any) => e.node));
    } catch (e: any) { res.status(500).json({ error: e.message }); }
  });

  // GET /api/products or /api/product/:handle
  app.get('/api/products', async (req, res) => {
    try {
      const q = `{
        products(first:50) { edges { node { id handle title descriptionHtml images(first:5){edges{node{url}}} variants(first:10){edges{node{id,availableForSale,price,quantityAvailable}}} } } }`;
      const data = await storefrontQuery(q);
      // Normalize Shopify data to match Product interface
      const normalizedProducts = data.data.products.edges.map((e: any) => {
        const node = e.node;
        const firstVariant = node.variants?.edges?.[0]?.node || {};
        return {
          id: node.id,
          name: node.title,
          title: node.title,
          description: node.descriptionHtml?.replace(/<[^>]*>/g, '') || node.title, // Strip HTML for plain description
          descriptionHtml: node.descriptionHtml,
          price: firstVariant.price || '0.00',
          category: node.handle?.split('-')[0] || 'jewelry', // Extract category from handle or use default
          images: node.images?.edges?.map((img: any) => img.node.url) || [],
          featured: 0, // Default values for mock fields
          bestseller: 0,
          availableForSale: firstVariant.availableForSale ? 1 : 0, // Convert boolean to integer
          inventoryQuantity: firstVariant.quantityAvailable || 0,
        };
      });
      res.json(normalizedProducts);
    } catch(e: any){ 
      // Fallback to mock data for development when Shopify credentials are not available
      const mockProducts = [
        {
          id: "1",
          name: "Delicate Gold Chain Necklace",
          description: "Elegant minimalist necklace perfect for everyday elegance. Crafted with precision and plated in lustrous gold.",
          price: "89.00",
          category: "necklaces",
          images: ["/attached_assets/generated_images/Gold_necklace_product_shot_f37a6274.png"],
          featured: 1,
          bestseller: 1,
          availableForSale: 1,
          inventoryQuantity: 5,
        },
        {
          id: "2", 
          name: "Classic Gold Stud Earrings",
          description: "Timeless stud earrings that complement any outfit. Hypoallergenic and comfortable for all-day wear.",
          price: "65.00",
          category: "earrings",
          images: ["/attached_assets/generated_images/Earrings_collection_display_8093c309.png"],
          featured: 1,
          bestseller: 1,
          availableForSale: 0,
          inventoryQuantity: 0,
        },
        {
          id: "3",
          name: "Elegant Drop Earrings",
          description: "Sophisticated drop earrings that add a touch of glamour to any ensemble. Perfect for special occasions.",
          price: "120.00", 
          category: "earrings",
          images: ["/attached_assets/generated_images/Earrings_collection_display_8093c309.png"],
          featured: 0,
          bestseller: 1,
          availableForSale: 1,
          inventoryQuantity: 3,
        },
        {
          id: "4",
          name: "Layered Gold Bracelet",
          description: "Beautiful layered bracelet that creates an effortless stacked look. Adjustable for perfect fit.",
          price: "95.00",
          category: "bracelets", 
          images: ["/attached_assets/generated_images/Jewelry_flat_lay_styling_46114c85.png"],
          featured: 1,
          bestseller: 0,
          availableForSale: 1,
          inventoryQuantity: 10,
        },
        {
          id: "5",
          name: "Statement Ring Set",
          description: "Curated set of three stunning rings designed to be worn together or separately.",
          price: "150.00",
          category: "rings",
          images: ["/attached_assets/generated_images/Jewelry_flat_lay_styling_46114c85.png"],
          featured: 0,
          bestseller: 1,
          availableForSale: 0,
          inventoryQuantity: 0,
        },
        {
          id: "6",
          name: "Enchanted Necklace & Earring Set",
          description: "Complete jewelry set featuring matching necklace and earrings. Perfect for gifting or special occasions.",
          price: "200.00",
          category: "sets",
          images: ["/attached_assets/generated_images/Hero_lifestyle_model_portrait_21aafece.png"],
          featured: 1,
          bestseller: 1,
          availableForSale: 1,
          inventoryQuantity: 2,
        }
      ];
      res.json(mockProducts);
    }
  });
  
  app.get('/api/product/:identifier', async (req, res) => {
    try {
      const identifier = req.params.identifier;
      let q: string;
      
      // Check if identifier is a Shopify GID or regular ID/handle
      if (identifier.startsWith('gid://shopify/Product/')) {
        // Use node query for Shopify GID
        q = `{
          node(id: "${identifier}") {
            ... on Product {
              id title descriptionHtml handle images(first:10){edges{node{url}}}
              variants(first:20){edges{node{id,availableForSale,price,sku,quantityAvailable}}}
            }
          }
        }`;
      } else {
        // Use productByHandle query for handle or assume it's a handle
        q = `{
          productByHandle(handle: "${identifier}") {
            id title descriptionHtml handle images(first:10){edges{node{url}}}
            variants(first:20){edges{node{id,availableForSale,price,sku,quantityAvailable}}}
          }
        }`;
      }
      
      const data = await storefrontQuery(q);
      // Get product from either node or productByHandle response
      const product = data.data.node || data.data.productByHandle;
      
      if (product) {
        const firstVariant = product.variants?.edges?.[0]?.node || {};
        const normalizedProduct = {
          id: product.id,
          name: product.title,
          title: product.title,
          description: product.descriptionHtml?.replace(/<[^>]*>/g, '') || product.title,
          descriptionHtml: product.descriptionHtml,
          price: firstVariant.price || '0.00',
          category: (product.handle || identifier)?.split('-')[0] || 'jewelry',
          images: product.images?.edges?.map((img: any) => img.node.url) || [],
          featured: 0,
          bestseller: 0,
          availableForSale: firstVariant.availableForSale ? 1 : 0,
          inventoryQuantity: firstVariant.quantityAvailable || 0,
        };
        res.json(normalizedProduct);
      } else {
        res.status(404).json({ error: "Product not found" });
      }
    } catch(e: any){ 
      // Fallback to mock data for development when Shopify credentials are not available
      const mockProducts = [
        {
          id: "1",
          name: "Delicate Gold Chain Necklace",
          title: "Delicate Gold Chain Necklace", 
          description: "Elegant minimalist necklace perfect for everyday elegance. Crafted with precision and plated in lustrous gold.",
          descriptionHtml: "<p>Elegant minimalist necklace perfect for everyday elegance. Crafted with precision and plated in lustrous gold.</p>",
          price: "89.00",
          category: "necklaces",
          images: ["/attached_assets/generated_images/Gold_necklace_product_shot_f37a6274.png"],
          featured: 1,
          bestseller: 1,
          availableForSale: 1,
          inventoryQuantity: 5,
        },
        {
          id: "2", 
          name: "Classic Gold Stud Earrings",
          title: "Classic Gold Stud Earrings",
          description: "Timeless stud earrings that complement any outfit. Hypoallergenic and comfortable for all-day wear.",
          descriptionHtml: "<p>Timeless stud earrings that complement any outfit. Hypoallergenic and comfortable for all-day wear.</p>",
          price: "65.00",
          category: "earrings",
          images: ["/attached_assets/generated_images/Earrings_collection_display_8093c309.png"],
          featured: 1,
          bestseller: 1,
          availableForSale: 0,
          inventoryQuantity: 0,
        },
        {
          id: "3",
          name: "Elegant Drop Earrings",
          title: "Elegant Drop Earrings",
          description: "Sophisticated drop earrings that add a touch of glamour to any ensemble. Perfect for special occasions.",
          descriptionHtml: "<p>Sophisticated drop earrings that add a touch of glamour to any ensemble. Perfect for special occasions.</p>",
          price: "120.00", 
          category: "earrings",
          images: ["/attached_assets/generated_images/Earrings_collection_display_8093c309.png"],
          featured: 0,
          bestseller: 1,
          availableForSale: 1,
          inventoryQuantity: 3,
        }
      ];
      const product = mockProducts.find(p => p.id === req.params.identifier || p.name.toLowerCase().includes(req.params.identifier.toLowerCase()));
      if (product) {
        res.json(product);
      } else {
        res.status(404).json({ error: "Product not found" });
      }
    }
  });

  app.get('/api/cart', (req, res) => res.json(DEV_CART));
  
  app.post('/api/cart/add', express.json(), (req, res) => {
    const { variantId, quantity=1 } = req.body;
    const existing = DEV_CART.items.find((i: CartItem) => i.variantId === variantId);
    if (existing) existing.quantity += quantity; else DEV_CART.items.push({ variantId, quantity });
    res.json(DEV_CART);
  });
  
  app.post('/api/cart/update', express.json(), (req, res) => {
    const { variantId, quantity } = req.body;
    DEV_CART.items = DEV_CART.items.map((i: CartItem) => i.variantId===variantId? {...i, quantity}: i);
    res.json(DEV_CART);
  });
  
  app.post('/api/cart/remove', express.json(), (req, res) => {
    const { variantId } = req.body;
    DEV_CART.items = DEV_CART.items.filter((i: CartItem) => i.variantId !== variantId);
    res.json(DEV_CART);
  });

  app.post('/api/cart/attributes', express.json(), (req, res) => {
    const { note, discountCode } = req.body;
    DEV_CART.note = note || DEV_CART.note;
    DEV_CART.discountCode = discountCode || DEV_CART.discountCode;
    res.json(DEV_CART);
  });

  const httpServer = createServer(app);
  return httpServer;
}