export default async function handler(req, res) {
  // Set CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  
  // Try gagstock API first
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const r = await fetch('https://gagstock.gleeze.com/grow-a-garden', {
      signal: controller.signal
    });
    clearTimeout(timeout);
    if (r.ok) {
      const data = await r.json();
      // Handle both possible response formats
      if (data.status === 'success' && data.data) {
        return res.json(data);
      }
      // Maybe the data IS the stock directly
      if (data.seed || data.gear || data.gearStock || data.seedStock) {
        return res.json({
          status: 'success',
          updated_at: data.updated_at || new Date().toISOString(),
          data: {
            seed: { items: data.seed?.items || data.seedStock || [] },
            gear: { items: data.gear?.items || data.gearStock || [] }
          },
          source: 'gagstock-alt'
        });
      }
      // Return whatever we got, wrapped
      return res.json({
        status: 'success',
        updated_at: new Date().toISOString(),
        data: data,
        source: 'gagstock-raw'
      });
    }
  } catch (e) {
    console.log('gagstock failed:', e.message);
  }

  // Try the VulcanValues API (used by many GAG trackers)
  try {
    const r2 = await fetch('https://growagarden.vulcanvalues.com/api/stock', {
      headers: { 'User-Agent': 'Growify/1.0' }
    });
    if (r2.ok) {
      const data2 = await r2.json();
      return res.json({
        status: 'success',
        updated_at: new Date().toISOString(),
        data: {
          seed: { items: data2.seedStock || data2.seeds || [] },
          gear: { items: data2.gearStock || data2.gear || [] }
        },
        source: 'vulcan'
      });
    }
  } catch (e) {
    console.log('vulcan failed:', e.message);
  }

  // Fallback: try scraping wiki
  try {
    const wikiRes = await fetch('https://growagarden2wiki.net/stock/', {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Growify/1.0)' }
    });
    if (wikiRes.ok) {
      const html = await wikiRes.text();
      // Look for any JSON data embedded in the page
      const matches = html.match(/(?:stockData|stock_data|__STOCK__|currentStock)\s*[=:]\s*(\{[\s\S]*?\})\s*[;,]/);
      if (matches) {
        try {
          const stockData = JSON.parse(matches[1]);
          return res.json({ status: 'success', data: stockData, source: 'wiki-parsed' });
        } catch {}
      }
      // Look for script src that might contain the API URL the wiki uses
      const apiMatch = html.match(/["'](https?:\/\/[^"']*?(?:stock|api)[^"']*?)["']/i);
      if (apiMatch) {
        try {
          const apiRes = await fetch(apiMatch[1]);
          if (apiRes.ok) {
            const apiData = await apiRes.json();
            return res.json({ status: 'success', data: apiData, source: 'wiki-api' });
          }
        } catch {}
      }
    }
  } catch (e) {
    console.log('wiki scrape failed:', e.message);
  }

  // Empty but valid response
  res.json({
    status: 'success',
    updated_at: new Date().toISOString(),
    data: { seed: { items: [] }, gear: { items: [] } },
    source: 'fallback'
  });
}
