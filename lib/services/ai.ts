export interface AnalysisResult {
  description: string;
  inferredName: string;
  colorHex: string;
  cloudinaryUrl: string;
}

export const aiService = {
  async analyzeProduct(data: {
    imageUrl: string;
    price: string;
    productName: string;
    productDescription: string;
    tipo?: 'producto' | 'servicio';
    businessContext: any;
  }): Promise<AnalysisResult> {
    const res = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    const json = await res.json();
    if (!res.ok) throw new Error(json.error || "Ocurrió un error al analizar la imagen con AI.");

    return {
      description: json.description,
      inferredName: json.inferredName,
      colorHex: json.colorHex,
      cloudinaryUrl: json.cloudinaryUrl,
    };
  }
};
