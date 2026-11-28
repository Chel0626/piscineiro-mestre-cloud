import { withSentryConfig } from "@sentry/nextjs";
import { fileURLToPath } from "node:url";

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Gera a pasta .next/standalone auto-contida para imagens Docker enxutas
  output: 'standalone',
  // Em monorepo, inclui arquivos da raiz (node_modules hoisted + workspaces) no standalone.
  // Usa fileURLToPath para resolver um caminho nativo do SO; new URL(...).pathname geraria
  // "/C:/..." no Windows, quebrando a saida do standalone (os error / diretorio errado).
  outputFileTracingRoot: fileURLToPath(new URL('../../', import.meta.url)),
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  transpilePackages: ['@piscineiro/shared'],
  // Configurações para deploy estável
  poweredByHeader: false,
  
  // Headers para evitar cache agressivo em desenvolvimento/produção
  async headers() {
    return [
      {
        source: '/sw.js',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-cache, no-store, must-revalidate'
          },
          {
            key: 'Service-Worker-Allowed',
            value: '/'
          }
        ]
      }
    ];
  }
};

// Evita que o browser tente buscar sourcemaps das fontes originais em dev
nextConfig.webpack = (config, { dev, isServer }) => {
  if (dev && !isServer) {
    config.devtool = false;
  }
  return config;
};

export default withSentryConfig(nextConfig, {
  // For all available options, see:
  // https://www.npmjs.com/package/@sentry/webpack-plugin#options

  org: "vrbtech",

  project: "piscineiromestre",

  // Token de upload de sourcemaps; ausente em builds Docker/produção sem CI
  authToken: process.env.SENTRY_AUTH_TOKEN,

  // Sem SENTRY_AUTH_TOKEN, desabilita o upload de sourcemaps para o build não quebrar
  sourcemaps: {
    disable: !process.env.SENTRY_AUTH_TOKEN,
  },

  // Only print logs for uploading source maps in CI
  silent: !process.env.CI,

  // For all available options, see:
  // https://docs.sentry.io/platforms/javascript/guides/nextjs/manual-setup/

  // Upload a larger set of source maps for prettier stack traces (increases build time)
  widenClientFileUpload: true,

  // Route browser requests to Sentry through a Next.js rewrite to circumvent ad-blockers.
  // This can increase your server load as well as your hosting bill.
  // Note: Check that the configured route will not match with your Next.js middleware, otherwise reporting of client-
  // side errors will fail.
  tunnelRoute: "/monitoring",

  // Automatically tree-shake Sentry logger statements to reduce bundle size
  disableLogger: true,

  // Enables automatic instrumentation of Vercel Cron Monitors. (Does not yet work with App Router route handlers.)
  // See the following for more information:
  // https://docs.sentry.io/product/crons/
  // https://vercel.com/docs/cron-jobs
  automaticVercelMonitors: true
});