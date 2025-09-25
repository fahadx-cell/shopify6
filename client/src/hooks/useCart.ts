import { useState, useEffect } from "react";
import type { Product } from "@shared/schema";

export interface CartItem {
  product: Product;
  quantity: number;
}

interface ServerCartItem {
  variantId: string;
  quantity: number;
}

interface ServerCart {
  items: ServerCartItem[];
}

export function useCart() {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [cart, setCart] = useState<ServerCart>({ items: [] });

  // Initialize cart from server on mount
  const initCart = async () => {
    try {
      const response = await fetch('/api/cart');
      const serverCart = await response.json();
      setCart(serverCart);
      // Convert server cart items to CartItems with product data
      // For now, we'll keep the existing cartItems state for UI compatibility
    } catch (error) {
      console.error('Failed to initialize cart:', error);
    }
  };

  useEffect(() => {
    initCart();
  }, []);

  const addToCart = async (product: Product, quantity: number = 1) => {
    const response = await fetch('/api/cart/add', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ variantId: product.id, quantity })
    });
    
    if (!response.ok) {
      throw new Error(`Failed to add to cart: ${response.status} ${response.statusText}`);
    }
    
    const updatedCart = await response.json();
    setCart(updatedCart);
    
    // Update local cartItems for UI compatibility
    setCartItems(prev => {
      const existingItem = prev.find(item => item.product.id === product.id);
      if (existingItem) {
        return prev.map(item =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [...prev, { product, quantity }];
    });
  };

  const removeFromCart = async (productId: string) => {
    try {
      const response = await fetch('/api/cart/remove', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ variantId: productId })
      });
      const updatedCart = await response.json();
      setCart(updatedCart);
      
      // Update local cartItems for UI compatibility
      setCartItems(prev => prev.filter(item => item.product.id !== productId));
    } catch (error) {
      console.error('Failed to remove from cart:', error);
    }
  };

  const updateQuantity = async (productId: string, quantity: number) => {
    if (quantity <= 0) {
      await removeFromCart(productId);
      return;
    }
    
    try {
      const response = await fetch('/api/cart/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ variantId: productId, quantity })
      });
      const updatedCart = await response.json();
      setCart(updatedCart);
      
      // Update local cartItems for UI compatibility
      setCartItems(prev =>
        prev.map(item =>
          item.product.id === productId
            ? { ...item, quantity }
            : item
        )
      );
    } catch (error) {
      console.error('Failed to update cart quantity:', error);
    }
  };

  const getCartTotal = () => {
    return cartItems.reduce((total, item) => 
      total + (parseFloat(item.product.price) * item.quantity), 0
    );
  };

  const getCartItemsCount = () => {
    return cartItems.reduce((total, item) => total + item.quantity, 0);
  };

  const clearCart = () => {
    setCartItems([]);
    setCart({ items: [] });
  };

  return {
    cartItems,
    cart,
    addToCart,
    removeFromCart,
    updateQuantity,
    getCartTotal,
    getCartItemsCount,
    clearCart,
    initCart,
  };
}