export interface CloudinaryProductUrlOptions {
  imageUrl: string;
  price: string;
  businessName: string;
  logoUrl?: string;
}

export function buildProductImageUrl({ imageUrl, price, businessName, logoUrl }: CloudinaryProductUrlOptions): string {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  // Validar y formatear el precio para evitar inyecciones o formatos raros. Aceptamos solo números con opcional punto decimal. Si no tiene signo de peso, se lo agregamos. Si el formato no es válido, usamos $0.00
  const priceSymbolVerification = /^\$?\d+(\.\d{1,2})?$/.test(price) ? (price.startsWith('$') ? price : `$${price}`) : '';
  const priceText = encodeURIComponent(priceSymbolVerification || '');

  const priceLayer = `co_white,l_text:Arial_80_bold:${priceText}/fl_layer_apply,g_south_east,x_40,y_40`;

  let watermarkLayer: string;
  if (logoUrl) {
    // URL-safe base64 encoding of the logo URL for Cloudinary l_fetch
    const b64 = Buffer.from(logoUrl).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
    watermarkLayer = `l_fetch:${b64},o_30,w_180/fl_layer_apply,g_south_west,x_20,y_20`;
  } else {
    // Text watermark: encode for Cloudinary (spaces → underscores for text layer)
    const encoded = encodeURIComponent(businessName.replace(/ /g, '_').slice(0, 30));
    watermarkLayer = `co_white,o_30,l_text:Arial_36_bold:${encoded}/fl_layer_apply,g_center`;
  }

  return `https://res.cloudinary.com/${cloudName}/image/fetch/w_1080,h_1080,c_pad,b_white,e_improve,f_webp,q_auto/${priceLayer}/${watermarkLayer}/${imageUrl}`;
}
