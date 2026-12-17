import { createClient } from "@/lib/supabase/server";
import { RedirectToLogin } from "./RedirectToLogin";
import PricingClient from "./PricingClient";
import { readProductCatalog } from "@/lib/product-catalog.server";
import type { Metadata } from "next";

export const metadata: Metadata = {
  robots: { index: false, follow: true },
};

export const dynamic = "force-dynamic";

export default async function PricingPage() {
  const supabase = createClient();

  let products: any[] | null = null;
  let error: any = null;

  try {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user || (!user.email_confirmed_at && !user.confirmed_at)) {
      return <RedirectToLogin />;
    }

    const result = await readProductCatalog();
    if (result.code) {
      error = { message: 'Failed to fetch products' };
    } else {
      products = result.products;
    }
  } catch {
    error = { message: 'Failed to fetch products' };
  }

  return <PricingClient products={products} error={error} />;
}

