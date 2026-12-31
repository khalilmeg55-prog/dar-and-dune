/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingRoot: process.cwd(),
  eslint: {
    ignoreDuringBuilds: true
  },
  // pdfkit charge ses polices AFM depuis son dossier data/ via fs : il faut
  // les embarquer dans le trace de la fonction serverless qui genere la facture.
  outputFileTracingIncludes: {
    '/api/invoice/**/*': ['./node_modules/pdfkit/js/data/**/*']
  },
  experimental: {
    serverActions: {
      bodySizeLimit: '12mb'
    }
  }
};

export default nextConfig;
