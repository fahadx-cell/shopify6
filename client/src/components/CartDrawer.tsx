import { Minus, Plus, X, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { 
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerTitle 
} from "@/components/ui/drawer";
import { useCart } from "@/hooks/useCart";
import { useToast } from "@/hooks/use-toast";
import { mockProducts } from "@/data/products";

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
}

export default function CartDrawer({ open, onClose }: CartDrawerProps) {
  const { cart, updateQuantity, removeFromCart } = useCart();
  const { toast } = useToast();

  // Derive cart items from server cart state and product lookup
  const cartItemsWithProducts = cart.items.map(item => {
    const product = mockProducts.find(p => p.id === item.variantId);
    return product ? { product, quantity: item.quantity } : null;
  }).filter((item): item is { product: any; quantity: number } => item !== null);

  // Calculate total from server cart state
  const cartTotal = cartItemsWithProducts.reduce((total, item) => 
    total + (parseFloat(item.product.price) * item.quantity), 0
  );

  const handleUpdateQuantity = async (productId: string, newQuantity: number) => {
    try {
      await updateQuantity(productId, newQuantity);
      toast({
        title: "Cart updated",
        description: "Item quantity has been updated.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update item quantity. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleRemoveItem = async (productId: string) => {
    try {
      await removeFromCart(productId);
      toast({
        title: "Item removed",
        description: "Item has been removed from your cart.",
      });
    } catch (error) {
      toast({
        title: "Error", 
        description: "Failed to remove item. Please try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <Drawer open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <DrawerContent className="max-h-[85vh]" data-testid="cart-drawer">
        <DrawerHeader className="border-b">
          <div className="flex items-center justify-between">
            <DrawerTitle data-testid="cart-drawer-title">
              Shopping Cart ({cart.items.length} {cart.items.length === 1 ? 'item' : 'items'})
            </DrawerTitle>
            <DrawerClose asChild>
              <Button 
                variant="ghost" 
                size="icon"
                onClick={onClose}
                data-testid="button-close-cart"
              >
                <X className="h-4 w-4" />
              </Button>
            </DrawerClose>
          </div>
        </DrawerHeader>
        
        <div className="flex-1 overflow-auto p-4">
          {cartItemsWithProducts.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground" data-testid="empty-cart-message">
                Your cart is empty
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {cartItemsWithProducts.map((item) => (
                <div 
                  key={item.product.id} 
                  className="flex items-center gap-4 border-b pb-4"
                  data-testid={`cart-item-${item.product.id}`}
                >
                  {/* Product Image */}
                  <img
                    src={item.product.images[0]}
                    alt={item.product.name}
                    className="w-16 h-16 object-cover rounded-md"
                    data-testid={`cart-item-image-${item.product.id}`}
                  />
                  
                  {/* Product Details */}
                  <div className="flex-1 min-w-0">
                    <h3 
                      className="font-medium text-sm line-clamp-2"
                      data-testid={`cart-item-name-${item.product.id}`}
                    >
                      {item.product.name}
                    </h3>
                    <p 
                      className="text-sm text-muted-foreground"
                      data-testid={`cart-item-price-${item.product.id}`}
                    >
                      ${item.product.price}
                    </p>
                  </div>
                  
                  {/* Quantity Controls */}
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => handleUpdateQuantity(item.product.id, item.quantity - 1)}
                      disabled={item.quantity <= 1}
                      data-testid={`button-decrease-${item.product.id}`}
                    >
                      <Minus className="h-3 w-3" />
                    </Button>
                    
                    <span 
                      className="w-8 text-center text-sm font-medium"
                      data-testid={`quantity-${item.product.id}`}
                    >
                      {item.quantity}
                    </span>
                    
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => handleUpdateQuantity(item.product.id, item.quantity + 1)}
                      data-testid={`button-increase-${item.product.id}`}
                    >
                      <Plus className="h-3 w-3" />
                    </Button>
                  </div>
                  
                  {/* Remove Button */}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-destructive hover:text-destructive"
                    onClick={() => handleRemoveItem(item.product.id)}
                    data-testid={`button-remove-${item.product.id}`}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
        
        {/* Footer with Total and Actions */}
        {cartItemsWithProducts.length > 0 && (
          <div className="border-t p-4 space-y-4">
            <div className="flex justify-between items-center">
              <span className="font-medium">Total:</span>
              <span 
                className="font-bold text-lg"
                data-testid="cart-total"
              >
                ${cartTotal.toFixed(2)}
              </span>
            </div>
            
            <div className="space-y-2">
              <Button 
                className="w-full" 
                size="lg"
                data-testid="button-checkout"
              >
                Proceed to Checkout
              </Button>
              <Button 
                variant="outline" 
                className="w-full"
                onClick={onClose}
                data-testid="button-continue-shopping"
              >
                Continue Shopping
              </Button>
            </div>
          </div>
        )}
      </DrawerContent>
    </Drawer>
  );
}