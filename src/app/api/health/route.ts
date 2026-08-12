import { NextResponse } from 'next/server';

/**
 * Health check endpoint.
 *
 * Used by:
 * - CI/CD deployment verification
 * - Uptime monitoring
 * - Load balancer health checks
 *
 * P0-S1: Returns static OK with no DB check.
 * P0-S2: Add Supabase connectivity check.
 */
export async function GET() {
  return NextResponse.json(
    {
      status: 'ok',
      timestamp: new Date().toISOString(),
      service: 'notasys',
      version: process.env['npm_package_version'] ?? '0.1.0',
      environment: process.env['NEXT_PUBLIC_APP_ENV'] ?? 'local',
    },
    { status: 200 }
  );
}
