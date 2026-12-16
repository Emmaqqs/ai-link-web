import { NextResponse } from 'next/server';

export async function POST(req: Request) {
    try {
        const { imageUrl, prompt } = await req.json();
        
        if (!imageUrl) return NextResponse.json({ error: "Missing image" }, { status: 400 });

        const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
        
        // Proper encoding is critical for image/fetch
        const encodedImageUrl = encodeURIComponent(imageUrl);
        
        // This transformation works on all tiers: 
        // 1. Auto-improve lighting (e_improve)
        // 2. Add professional padding and white background (c_pad,b_white) - Amazon Style
        // 3. Auto format and quality (f_auto,q_auto)
        const transformedUrl = `https://res.cloudinary.com/${cloudName}/image/fetch/f_auto,q_auto,e_improve,w_1080,h_1080,c_pad,b_white/${encodedImageUrl}`;

        return NextResponse.json({ 
            success: true, 
            transformedUrl 
        });
    } catch (e: any) {
        return NextResponse.json({ error: e.message }, { status: 500 });
    }
}
