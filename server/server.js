import 'dotenv/config';
import express from 'express';
import cors from 'cors';

const app = express();
const PORT = process.env.PORT || 3001;
const APIFY_TOKEN = process.env.APIFY_TOKEN;
const ACTOR_ID = 'pintostudio~youtube-transcript-scraper';

if (!APIFY_TOKEN) {
  console.error('ERROR: APIFY_TOKEN is not set. Copy .env.example to .env and fill in your token.');
  process.exit(1);
}

app.use(cors());
app.use(express.json());

app.post('/api/transcript', async (req, res) => {
  const { videoUrl } = req.body;

  if (!videoUrl || typeof videoUrl !== 'string') {
    return res.status(400).json({ error: 'videoUrl (string) is required' });
  }

  try {
    const apifyUrl = `https://api.apify.com/v2/acts/${ACTOR_ID}/run-sync-get-dataset-items?token=${APIFY_TOKEN}`;

    const apifyRes = await fetch(apifyUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ videoUrl })
    });

    if (!apifyRes.ok) {
      const details = await apifyRes.text();
      return res.status(apifyRes.status).json({
        error: `Apify returned ${apifyRes.status}`,
        details
      });
    }

    const data = await apifyRes.json();
    res.json(data);
  } catch (err) {
    console.error('Apify call failed:', err);
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});
