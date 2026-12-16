import { ImageResponse } from "next/og";
import { createClient } from "@supabase/supabase-js";

export const runtime = "edge";
export const alt = "Tienda en AiLink";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || "",
    process.env.SUPABASE_SERVICE_ROLE_KEY || ""
);

export default async function Image({ params }: { params: { id: string } }) {
    const { id } = params;
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);

    const { data: business } = isUuid
        ? await supabaseAdmin.from("perfiles_negocio").select("*").eq("id", id).single()
        : await supabaseAdmin.from("perfiles_negocio").select("*").eq("store_username", id).single();

    if (!business) {
        return new ImageResponse(
            (
                <div style={{ width: "100%", height: "100%", display: "flex", backgroundColor: "#050505", color: "white", alignItems: "center", justifyContent: "center", fontSize: 48, fontWeight: 900 }}>
                    Tienda no encontrada
                </div>
            ),
            { ...size }
        );
    }

    const brandColor = business.color_marca || "#FF4D00";

    return new ImageResponse(
        (
            <div
                style={{
                    width: "100%",
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: "#050505",
                    color: "white",
                    padding: 64,
                    backgroundImage: `radial-gradient(circle at 50% -20%, ${brandColor}40, transparent 60%)`,
                }}
            >
                {business.logo_url ? (
                    <img
                        src={business.logo_url}
                        alt="Logo"
                        style={{
                            width: 160,
                            height: 160,
                            borderRadius: 40,
                            objectFit: "cover",
                            marginBottom: 40,
                            border: "4px solid rgba(255,255,255,0.1)",
                        }}
                    />
                ) : (
                    <div style={{
                        width: 160,
                        height: 160,
                        borderRadius: 40,
                        backgroundColor: brandColor,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 64,
                        fontWeight: 900,
                        marginBottom: 40,
                        border: "4px solid rgba(255,255,255,0.1)"
                    }}>
                        {business.nombre_negocio?.charAt(0)?.toUpperCase()}
                    </div>
                )}
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
                    <h1 style={{ fontSize: 80, fontWeight: 900, fontStyle: "italic", textTransform: "uppercase", letterSpacing: "-0.05em", margin: 0, color: "white" }}>
                        {business.nombre_negocio}
                    </h1>
                    {business.eslogan && (
                        <p style={{ fontSize: 32, fontWeight: 500, fontStyle: "italic", color: "rgba(255,255,255,0.6)", marginTop: 24, maxWidth: "80%" }}>
                            &quot;{business.eslogan}&quot;
                        </p>
                    )}
                </div>
                <div style={{ display: "flex", position: "absolute", bottom: 40, alignItems: "center", gap: 12 }}>
                    <span style={{ fontSize: 24, fontWeight: 900, color: brandColor, letterSpacing: "0.1em", textTransform: "uppercase" }}>AiLink Store</span>
                </div>
            </div>
        ),
        { ...size }
    );
}
