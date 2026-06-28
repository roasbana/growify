export default async function handler(req, res) {
  const { username } = req.query;
  if (!username) return res.status(400).json({ error: 'Missing username' });

  try {
    const userRes = await fetch('https://users.roblox.com/v1/usernames/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ usernames: [username], excludeBannedUsers: false })
    });
    const userData = await userRes.json();
    if (!userData.data || !userData.data.length) {
      return res.status(404).json({ error: 'Username not found' });
    }

    const user = userData.data[0];
    let avatarUrl = '';
    try {
      const thumbRes = await fetch(
        `https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${user.id}&size=60x60&format=png&isCircular=false`
      );
      const thumbData = await thumbRes.json();
      avatarUrl = thumbData.data?.[0]?.imageUrl || '';
    } catch {}

    res.json({ id: user.id, name: user.name, displayName: user.displayName || user.name, avatarUrl });
  } catch (err) {
    res.status(502).json({ error: 'Could not reach Roblox API' });
  }
}
