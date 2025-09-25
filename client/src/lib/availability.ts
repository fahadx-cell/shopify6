import type { Product } from "@shared/schema";

/**
 * Check if a product is available for purchase
 * Handles both integer (1/0) and boolean values for availableForSale
 * Uses conservative approach: defaults inventory to 0 if unknown
 */
export function isProductAvailable(product: Product): boolean {
  // Convert availableForSale to boolean (handle both integer and boolean formats)
  const available = !!(product.availableForSale);
  
  // Use conservative approach: default to 0 if inventory is unknown
  const qty = product.inventoryQuantity ?? 0;
  
  return available && qty > 0;
}