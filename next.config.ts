import type { NextConfig } from 'next';
import { withSentryConfig } from '@sentry/nextjs/config';

// Define the base Next.js configuration
const baseConfig: NextConfig = {
  // Put the metadata in <head> for every visitor: the crawlers of some apps (Zalo among them) may
  // not be on the list of Next and would miss metadata streamed into the body.
  htmlLimitedBots: /.*/,
  output: process.env.BUILD_STANDALONE === 'true' ? 'standalone' : undefined,
  images: {
    // Next 16 refuses to optimize images that resolve to localhost/private IPs,
    // which is where the backend media lives in dev and in the Docker network.
    dangerouslyAllowLocalIP: true,
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '8000'
      },
      {
        protocol: 'http',
        hostname: '14.225.86.33',
        port: '8000'
      },
      {
        protocol: 'https',
        hostname: 'api.vietnamseed.com.vn'
      }
    ]
  },
  experimental: {
    agentUpgrade: 'security',
    proxyClientMaxBodySize: '50mb'
  },
  transpilePackages: ['geist'],
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production'
  }
};

let configWithPlugins = baseConfig;

// Conditionally enable Sentry configuration
if (!process.env.NEXT_PUBLIC_SENTRY_DISABLED) {
  configWithPlugins = withSentryConfig(configWithPlugins, {
    org: process.env.NEXT_PUBLIC_SENTRY_ORG,
    project: process.env.NEXT_PUBLIC_SENTRY_PROJECT,
    // Only print logs for uploading source maps in CI
    silent: !process.env.CI,

    // Upload a larger set of source maps for prettier stack traces (increases build time)
    widenClientFileUpload: true,

    // Route browser requests to Sentry through a Next.js rewrite to circumvent ad-blockers.
    tunnelRoute: '/monitoring',

    // Disable Sentry telemetry
    telemetry: false,

    // Annotate React components for readable breadcrumbs and replays (webpack and Turbopack)
    reactComponentAnnotation: {
      enabled: true
    },

    // Strip Sentry SDK debug logging from the bundle
    bundleSizeOptimizations: {
      excludeDebugStatements: true
    },

    // Disable source map upload when org/project are not configured
    sourcemaps: {
      disable: !process.env.NEXT_PUBLIC_SENTRY_ORG || !process.env.NEXT_PUBLIC_SENTRY_PROJECT
    }
  });
}

const nextConfig = configWithPlugins;
export default nextConfig;
