export default async function handler(req, res) {
  // Try gagstock API first
  try {
    const r = await fetch('https://gagstock.gleeze.com/grow-a-garden');
    if (r.ok) {
      const data = await r.json();
      if (data.status === 'success') return res.json(data);
    }
  } catch {}

  // Fallback: try scraping growagarden2wiki.net stock page for any embedded data
  try {
    const wikiRes = await fetch('https://growagarden2wiki.net/stock/', {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Growify/1.0)' }
    });
    if (wikiRes.ok) {
      const html = await wikiRes.text();
      // Look for embedded stock JSON in the page
      const jsonMatch = html.match(/window\.__STOCK_DATA__\s*=\s*(\{[\s\S]*?\});/) ||
                        html.match(/"stockData"\s*:\s*(\{[\s\S]*?\})\s*[,}]/) ||
                        html.match(/data-stock='([^']+)'/);
      if (jsonMatch) {
        const stockData = JSON.parse(jsonMatch[1]);
        return res.json({ status: 'success', data: stockData, source: 'wiki' });
      }
    }
  } catch {}

  // Final fallback: empty but valid response so the UI doesn't break
  res.json({
    status: 'success',
    updated_at: new Date().toISOString(),
    data: { seed: { items: [] }, gear: { items: [] } },
    source: 'fallback',
    note: 'Primary stock APIs unavailable — showing empty. Will retry on next poll.'
  });
}
