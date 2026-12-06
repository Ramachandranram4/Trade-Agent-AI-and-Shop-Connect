/**
 * Free geocoding via OpenStreetMap Nominatim — no API key required.
 * Rate limit: 1 req/sec. Fine for single save actions.
 */
export async function geocodeAddress(
  address: string,
  city: string
): Promise<{ lat: number; lng: number } | null> {
  const query = encodeURIComponent(`${address}, ${city}, India`);
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?q=${query}&format=json&limit=1&countrycodes=in`,
      {
        headers: {
          // Nominatim requires a meaningful User-Agent — identify the app
          "User-Agent": "ShopConnect-TradeAgent/1.0",
        },
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) return null;
    return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
  } catch {
    return null;
  }
}
