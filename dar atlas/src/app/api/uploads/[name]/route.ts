import { readUpload } from '@/lib/uploads';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;

  try {
    const file = await readUpload(name);
    if (!file) return new Response('Not found', { status: 404 });

    return new Response(file.data, {
      headers: {
        'Content-Type': file.contentType,
        'Content-Length': String(file.data.byteLength),
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff'
      }
    });
  } catch (error) {
    console.error('Serving uploaded file failed', error);
    return new Response('Not found', { status: 404 });
  }
}
