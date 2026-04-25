export type UserRole = "buyer" | "reseller" | "admin";

export type User = {
  id: number;
  name: string;
  email: string;
  role?: UserRole;
};

export type Product = {
  id: number;
  name: string;
  description: string | null;
  price: string | number;
  category_id: number;
  category_name?: string | null;
};

export type Category = {
  id: number;
  name: string;
};

export type CartItem = {
  cart_item_id: number;
  product_id: number;
  quantity: number;
  name: string;
  description: string | null;
  price: string | number;
};

export type OrderSummary = {
  id: number;
  total: number;
  status: string;
  createdAt: string;
  items: { productId: number; name: string; quantity: number; price: number }[];
};
