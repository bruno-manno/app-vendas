export type CartVariants = {
  size?: string;
  color?: string;
};

export type CartItem = {
  productId: string;
  productName: string;
  quantity: number;
  price: number;
  variants: CartVariants;
  isOutOfStock?: boolean;
  link: string;
};

const CART_STORAGE_KEY = "appvendas.publicCart";
const CART_UPDATED_EVENT = "appvendas:cart-updated";

function normalizeText(value?: string) {
  return (value ?? "").trim().toLowerCase();
}

function normalizeVariants(variants?: CartVariants): CartVariants {
  const size = variants?.size?.trim();
  const color = variants?.color?.trim();
  return {
    ...(size ? { size } : {}),
    ...(color ? { color } : {}),
  };
}

function sameVariants(a?: CartVariants, b?: CartVariants) {
  return normalizeText(a?.size) === normalizeText(b?.size) && normalizeText(a?.color) === normalizeText(b?.color);
}

function canUseStorage() {
  return typeof window !== "undefined";
}

function emitCartUpdated() {
  if (!canUseStorage()) return;
  window.dispatchEvent(new Event(CART_UPDATED_EVENT));
}

function parseCart(rawValue: string | null): CartItem[] {
  if (!rawValue) return [];
  try {
    const parsed = JSON.parse(rawValue) as unknown;
    if (!Array.isArray(parsed)) return [];

    const items: CartItem[] = [];
    for (const item of parsed) {
      const entry = item as Partial<CartItem>;
      if (!entry.productId || !entry.productName || !entry.link) continue;

      const quantity = Math.max(1, Number(entry.quantity) || 1);
      const price = Number(entry.price);

      items.push({
        productId: entry.productId,
        productName: entry.productName,
        quantity,
        price: Number.isFinite(price) ? price : 0,
        variants: normalizeVariants(entry.variants),
        isOutOfStock: Boolean(entry.isOutOfStock),
        link: entry.link,
      });
    }

    return items;
  } catch {
    return [];
  }
}

function writeCart(cart: CartItem[]) {
  if (!canUseStorage()) return;
  window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  emitCartUpdated();
}

export function getCart() {
  if (!canUseStorage()) return [] as CartItem[];
  return parseCart(window.localStorage.getItem(CART_STORAGE_KEY));
}

export function clearCart() {
  if (!canUseStorage()) return;
  window.localStorage.removeItem(CART_STORAGE_KEY);
  emitCartUpdated();
}

export function addToCart(item: CartItem) {
  const cart = getCart();
  const variants = normalizeVariants(item.variants);
  const index = cart.findIndex((entry) => entry.productId === item.productId && sameVariants(entry.variants, variants));

  if (index >= 0) {
    cart[index] = {
      ...cart[index],
      quantity: cart[index].quantity + Math.max(1, Number(item.quantity) || 1),
    };
  } else {
    cart.push({
      ...item,
      quantity: Math.max(1, Number(item.quantity) || 1),
      price: Number.isFinite(Number(item.price)) ? Number(item.price) : 0,
      variants,
      isOutOfStock: Boolean(item.isOutOfStock),
    });
  }

  writeCart(cart);
  return cart;
}

export function removeFromCart(productId: string, variants?: CartVariants) {
  const cart = getCart().filter((item) => !(item.productId === productId && sameVariants(item.variants, variants)));
  writeCart(cart);
  return cart;
}

export function updateQuantity(productId: string, variants?: CartVariants, quantity?: number) {
  const parsedQuantity = Number(quantity);
  const cart = getCart()
    .map((item) => {
      if (!(item.productId === productId && sameVariants(item.variants, variants))) return item;
      return { ...item, quantity: Math.max(0, Number.isFinite(parsedQuantity) ? parsedQuantity : item.quantity) };
    })
    .filter((item) => item.quantity > 0);

  writeCart(cart);
  return cart;
}

export function formatVariants(variants?: CartVariants) {
  const lines: string[] = [];
  if (variants?.size) lines.push(`Tamanho: ${variants.size}`);
  if (variants?.color) lines.push(`Cor: ${variants.color}`);
  return lines.join("\n");
}

function toAbsoluteUrl(link: string, baseUrl?: string) {
  if (/^https?:\/\//i.test(link)) return link;
  if (!baseUrl) return link;
  const normalizedBase = baseUrl.replace(/\/$/, "");
  const normalizedPath = link.startsWith("/") ? link : `/${link}`;
  return `${normalizedBase}${normalizedPath}`;
}

function formatPrice(price: number) {
  const safePrice = Number.isFinite(price) ? price : 0;
  const formatted = safePrice.toFixed(2).replace(/\.00$/, "");
  return `R$${formatted}`;
}

export function generateWhatsappMessage(cart: CartItem[], baseUrl?: string) {
  if (!cart.length) return "";
  const header = "Olá! Quero comprar:";
  const itemsText = cart.map((item) => {
    const itemLines = [`${item.quantity}x ${item.productName}`];
    const variantsText = formatVariants(item.variants);
    if (variantsText) itemLines.push(variantsText);
    if (item.isOutOfStock) itemLines.push("Gostaria de encomendar este produto");
    itemLines.push(formatPrice(item.price));
    itemLines.push("");
    itemLines.push(toAbsoluteUrl(item.link, baseUrl));
    return itemLines.join("\n");
  });
  return `${header}\n\n${itemsText.join("\n\n")}`;
}

export function buildWhatsappCheckoutLink(whatsappNumber: string, cart: CartItem[], baseUrl?: string) {
  const normalizedNumber = whatsappNumber.replace(/\D/g, "");
  const message = generateWhatsappMessage(cart, baseUrl);
  if (!normalizedNumber || !message) return "";
  return `https://wa.me/${normalizedNumber}?text=${encodeURIComponent(message)}`;
}

export function getCartUpdatedEventName() {
  return CART_UPDATED_EVENT;
}
