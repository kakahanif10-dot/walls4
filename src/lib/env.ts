const required = [
  "NEXT_PUBLIC_WHOP_CHECKOUT_LIFETIME_URL",
  "WHOP_API_KEY",
  "WHOP_PRODUCT_ID",
  "WHOP_CLIENT_ID",
  "WHOP_CLIENT_SECRET",
  "SESSION_SECRET",
] as const;

export function missingEnv(): string[] {
  return required.filter((name) => !process.env[name]?.trim());
}

export function authEnv() {
  return {
    apiKey: process.env.WHOP_API_KEY?.trim() || "",
    productId: process.env.WHOP_PRODUCT_ID?.trim() || "",
    clientId: process.env.WHOP_CLIENT_ID?.trim() || "",
    clientSecret: process.env.WHOP_CLIENT_SECRET?.trim() || "",
    sessionSecret: process.env.SESSION_SECRET?.trim() || "",
    checkoutUrl: process.env.NEXT_PUBLIC_WHOP_CHECKOUT_LIFETIME_URL?.trim() || "",
  };
}
