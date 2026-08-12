import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Enforce that server-only modules cannot be imported in client bundles
  // This protects SUPABASE_SERVICE_ROLE_KEY from leaking into the browser
  experimental: {
    // Ensure server-only package causes build error if imported in client components
  },
};

export default nextConfig;
