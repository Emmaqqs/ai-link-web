/**
 * Layout for public product landing pages (/p/[slug]).
 *
 * Kept as a pure Server Component — no 'use client', no Toaster, no
 * ErrorBoundary — so zero extra JS is shipped to visitors of the storefront.
 *
 * Preconnects here are specific to the two image CDNs used on the product page
 * (Supabase Storage for raw uploads, Cloudinary for rendered assets), which
 * shaves ~100-200ms off the product image fetch (the LCP element).
 */
export default function ProductLandingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      {/* Image CDN preconnects — scoped to /p/* so they don't pollute other routes */}
      <link rel="preconnect" href="https://res.cloudinary.com" crossOrigin="anonymous" />
      <link rel="preconnect" href={`https://${process.env.NEXT_PUBLIC_SUPABASE_URL?.replace('https://', '') ?? ''}`} crossOrigin="anonymous" />
      {children}
    </>
  );
}
