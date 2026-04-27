import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface ExtractedClaim {
  data_zgloszenia: string | null;
  klient: {
    imie_nazwisko: string | null;
    numer_zamowienia: string | null;
  };
  opis_wady: string | null;
  zadanie_klienta: "zwrot" | "naprawa" | "wymiana" | string | null;
  produkt: string | null;
  explanation_thinking?: string;
}

export async function extractClaimFromPdf(base64Data: string, mimeType: string): Promise<ExtractedClaim> {
  const model = ai.models.generateContent({
    model: "gemini-2.0-flash",
    contents: [
      {
        parts: [
          {
            inlineData: {
              data: base64Data,
              mimeType: mimeType,
            },
          },
          {
            text: "Jesteś ekspertem od analizy dokumentów PDF. Twoim jedynym zadaniem jest odczytanie danych z przesłanych reklamacji i zwrócenie odpowiedzi w formacie JSON.",
          },
        ],
      },
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          data_zgloszenia: {
            type: Type.STRING,
            description: "Data zgłoszenia w formacie RRRR-MM-DD",
          },
          klient: {
            type: Type.OBJECT,
            properties: {
              imie_nazwisko: { type: Type.STRING },
              numer_zamowienia: { type: Type.STRING },
            },
            required: ["imie_nazwisko", "numer_zamowienia"],
          },
          opis_wady: { type: Type.STRING },
          zadanie_klienta: { 
            type: Type.STRING,
            description: "Żądanie klienta: zwrot, naprawa, wymiana lub inny tekst jeśli nie pasuje"
          },
          produkt: { type: Type.STRING },
        },
        required: ["data_zgloszenia", "klient", "opis_wady", "zadanie_klienta", "produkt"],
      },
    },
  });

  const response = await model;
  const text = response.text || "{}";
  try {
    return JSON.parse(text) as ExtractedClaim;
  } catch (e) {
    console.error("Failed to parse Gemini response as JSON:", text);
    throw new Error("Nie udało się przetworzyć odpowiedzi AI na format JSON.");
  }
}
