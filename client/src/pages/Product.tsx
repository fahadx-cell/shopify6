import { useParams } from "wouter";
import { useState, useEffect } from "react";
import Header from "@/components/Header";
import ProductDetails from "@/components/ProductDetails";
import Footer from "@/components/Footer";
import type { Product as BaseProduct } from "@shared/schema";

// Extended product type that includes Shopify API fields
type ExtendedProduct = BaseProduct & {
  title?: string;
  descriptionHtml?: string;
};

export default function Product() {
  const { id } = useParams();
  const [product, setProduct] = useState<ExtendedProduct | null>(null);
  const [selectedVariant, setSelectedVariant] = useState(null);

  useEffect(() => {
    const handle = id || 'some-default-handle';
    fetch(`/api/product/${handle}`).then(r=>r.json()).then(p => {
      if (p.error) {
        console.error('API Error:', p.error);
        setProduct(null);
      } else {
        setProduct(p);
        setSelectedVariant(p.variants?.[0]?.id || null);
      }
    }).catch(console.error);
  }, [id]);

  if (!product) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-foreground mb-4">Product Not Available</h1>
            <p className="text-muted-foreground">This product is currently unavailable or the store is not configured yet.</p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="flex-1">
        <ProductDetails product={product} />
      </main>
      <Footer />
    </div>
  );
}