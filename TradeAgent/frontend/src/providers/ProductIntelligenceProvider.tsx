import React, { createContext, useContext, useState, useCallback } from "react";
import { useAuth } from "../hooks/useAuth";
import { searchProducts, getProductTrust } from "../api/productIntelligence";
import type { ProductData, CustomerPreferences } from "../types";

interface ProductIntelligenceContextValue {
  products: ProductData[];
  isLoading: boolean;
  currentStep: "searching" | "aggregating" | "analyzing" | "generating" | "completed";
  progress: number;
  selectedProducts: ProductData[];
  comparisonProducts: ProductData[];
  isComparisonOpen: boolean;
  searchProducts: (params: {
    query: string;
    category?: string;
    preferences: CustomerPreferences;
  }) => Promise<void>;
  toggleProductSelection: (product: ProductData) => void;
  addToQuote: () => void;
  openComparison: (productId: string) => void;
  closeComparison: () => void;
  addProductsToComparison: (productIds: string[]) => void;
  trustAnalysis: (productId: string) => Promise<unknown>;
}

const ProductIntelligenceContext = createContext<ProductIntelligenceContextValue | null>(null);

export function useProductIntelligence() {
  const context = useContext(ProductIntelligenceContext);
  if (!context) {
    throw new Error("useProductIntelligence must be used within ProductIntelligenceProvider");
  }
  return context;
}

export function ProductIntelligenceProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = useAuth();
  const [products, setProducts] = useState<ProductData[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState<"searching" | "aggregating" | "analyzing" | "generating" | "completed">("completed");
  const [progress, setProgress] = useState(0);
  const [selectedProducts, setSelectedProducts] = useState<ProductData[]>([]);
  const [comparisonProducts, setComparisonProducts] = useState<ProductData[]>([]);
  const [isComparisonOpen, setIsComparisonOpen] = useState(false);

  const searchProductsAction = useCallback(async ({
    query,
    category,
    preferences,
  }: {
    query: string;
    category?: string;
    preferences: CustomerPreferences;
  }) => {
    setIsLoading(true);
    setCurrentStep("searching");
    setProgress(0);
    setProducts([]);
    setSelectedProducts([]);
    setComparisonProducts([]);

    try {
      const searchParams: any = {
        query,
        budget: preferences.budget,
        currency: user?.currency || "INR",
      };

      if (category) searchParams.category = category;
      if (preferences.brand) searchParams.brands = [preferences.brand];
      if (preferences.features?.length) searchParams.features = preferences.features;

      const response = await searchProducts(searchParams);
      setProducts(response.products);

      setCurrentStep("completed");
      setProgress(100);
    } catch (error) {
      console.error("Product search failed:", error);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  const toggleProductSelection = useCallback((product: ProductData) => {
    setSelectedProducts((prev) => {
      const isSelected = prev.some((p) => p.id === product.id);
      if (isSelected) {
        return prev.filter((p) => p.id !== product.id);
      }
      return [...prev, product];
    });
  }, []);

  const openComparison = useCallback((productId: string) => {
    const product = products.find((p) => p.id === productId);
    if (product) {
      setComparisonProducts([product]);
      setIsComparisonOpen(true);
    }
  }, [products]);

  const closeComparison = useCallback(() => {
    setIsComparisonOpen(false);
    setComparisonProducts([]);
  }, []);

  const addProductsToComparison = useCallback((productIds: string[]) => {
    const newProducts = productIds
      .map((id) => products.find((p) => p.id === id))
      .filter(Boolean) as ProductData[];
    setComparisonProducts(newProducts);
    setIsComparisonOpen(true);
  }, [products]);

  const addToQuote = useCallback(() => {
    // This will be called by the parent component to add selected products to the quote
    console.log("Selected products for quote:", selectedProducts);
  }, [selectedProducts]);

  const trustAnalysis = useCallback(async (productId: string) => {
    try {
      const analysis = await getProductTrust(productId);
      console.log("Trust analysis:", analysis);
      return analysis;
    } catch (error) {
      console.error("Failed to get trust analysis:", error);
      return null;
    }
  }, []);

  const value = {
    products,
    isLoading,
    currentStep,
    progress,
    selectedProducts,
    comparisonProducts,
    isComparisonOpen,
    searchProducts: searchProductsAction,
    toggleProductSelection,
    addToQuote,
    openComparison,
    closeComparison,
    addProductsToComparison,
    trustAnalysis,
  };

  return (
    <ProductIntelligenceContext.Provider value={value}>
      {children}
    </ProductIntelligenceContext.Provider>
  );
}