import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { saveUpload } from '@/lib/uploads';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Envoi d'une seule image a la fois (multipart). Chaque requete reste sous la
 * limite de charge utile des Netlify Functions (~6 Mo), contrairement a un
 * Server Action qui embarquerait plusieurs photos.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || (user.role !== 'ARTISAN' && user.role !== 'ADMIN')) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get('file');
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: 'invalid' }, { status: 400 });
  }

  const saved = await saveUpload(file);
  if ('error' in saved) {
    return NextResponse.json({ error: saved.error }, { status: saved.error === 'failed' ? 500 : 400 });
  }

  return NextResponse.json({ url: saved.url }, { status: 201 });
}
