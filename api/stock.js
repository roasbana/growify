export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  
  // Fetch seeds from gag.gg (their actual working API)
  let seeds = [];
  try {
    const r = await fetch('https://gag.gg/api/seed-restock', {
      headers: { 'User-Agent': 'Growify/1.0' }
    });
    if (r.ok) {
      const data = await r.json();
      seeds = (data.seeds || []).map(s => ({
        name: s.name,
        inStock: s.inStockNow || (s.lastStockedAt !== null && (data.window - s.lastStockedAt) < 300),
        quantity: s.lastQty || 0,
        lastSeen: s.lastStockedAt,
        rarity: s.rarity || null
      }));
    }
  } catch (e) {
    console.log('gag.gg seed fetch failed:', e.message);
  }

  // Try gagstock for gear
  let gear = [];
  try {
    const r2 = await fetch('https://gagstock.gleeze.com/grow-a-garden');
    if (r2.ok) {
      const d2 = await r2.json();
      if (d2.data && d2.data.gear && d2.data.gear.items) {
        gear = d2.data.gear.items;
      }
    }
  } catch (e) {
    console.log('gagstock gear fetch failed:', e.message);
  }

  // Build rarity map from gag.gg's known seed list
  const RARITY = {
    'Tulip':'Uncommon','Tomato':'Uncommon','Apple':'Uncommon',
    'Bamboo':'Rare','Corn':'Rare','Cactus':'Rare','Pineapple':'Rare',
    'Mushroom':'Epic','Green Bean':'Epic','Banana':'Epic','Grape':'Epic','Coconut':'Epic','Mango':'Epic',
    'Dragon Fruit':'Legendary','Acorn':'Legendary','Cherry':'Legendary','Sunflower':'Legendary',
    'Venus Fly Trap':'Mythic','Pomegranate':'Mythic','Poison Apple':'Mythic','Venom Spitter':'Mythic',
    'Moon Bloom':'Super',"Dragon's Breath":'Super'
  };

  // Add rarity to seeds if missing
  seeds = seeds.map(s => ({
    ...s,
    rarity: s.rarity || RARITY[s.name] || 'Common'
  }));

  const inStockSeeds = seeds.filter(s => s.inStock);
  const allSeeds = seeds;

  res.json({
    status: 'success',
    updated_at: new Date().toISOString(),
    data: {
      seed: {
        items: inStockSeeds.length > 0 ? inStockSeeds : [],
        all: allSeeds
      },
      gear: { items: gear }
    },
    source: 'gag.gg'
  });
}
