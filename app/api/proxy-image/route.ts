import { NextResponse } from 'next/server';

const ALLOWED_HOSTNAMES = [
    'supabase.co',
    'supabase.in',
    'res.cloudinary.com',
];

function isAllowedUrl(rawUrl: string): boolean {
    try {
        const { hostname, protocol } = new URL(rawUrl);
        if (protocol !== 'https:') return false;
        return ALLOWED_HOSTNAMES.some(allowed => hostname === allowed || hostname.endsWith(`.${allowed}`));
    } catch {
        return false;
    }
}

export async function GET(req: Request) {
    const { searchParams } = new URL(req.url);
    const url = searchParams.get('url');

    if (!url) return NextResponse.json({ error: 'URL is required' }, { status: 400 });

    const decoded = decodeURIComponent(url);

    if (!isAllowedUrl(decoded)) {
        return NextResponse.json({ error: 'URL not allowed' }, { status: 403 });
    }

    try {
        const response = await fetch(decoded);
        if (!response.ok) throw new Error("Failed to fetch image");

        const blob = await response.blob();

        return new NextResponse(blob, {
            headers: {
                'Content-Type': response.headers.get('content-type') || 'image/jpeg',
                'Cache-Control': 'public, max-age=31536000, immutable'
            }
        });
    } catch (e: any) {
        return NextResponse.json({ error: e.message }, { status: 500 });
    }
}
