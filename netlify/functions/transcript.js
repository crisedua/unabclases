const ACTOR_ID = 'pintostudio~youtube-transcript-scraper';

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return json(405, { error: 'Method Not Allowed' });
  }

  const APIFY_TOKEN = process.env.APIFY_TOKEN;
  if (!APIFY_TOKEN) {
    return json(500, { error: 'APIFY_TOKEN not configured on the server' });
  }

  let body;
  try {
    body = JSON.parse(event.body || '{}');
  } catch {
    return json(400, { error: 'Invalid JSON body' });
  }

  const { videoUrl } = body;
  if (!videoUrl || typeof videoUrl !== 'string') {
    return json(400, { error: 'videoUrl (string) is required' });
  }

  const apifyUrl =
    `https://api.apify.com/v2/acts/${ACTOR_ID}` +
    `/run-sync-get-dataset-items?token=${APIFY_TOKEN}`;

  try {
    const apifyRes = await fetch(apifyUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ videoUrl })
    });

    const text = await apifyRes.text();

    if (!apifyRes.ok) {
      return json(apifyRes.status, {
        error: `Apify returned ${apifyRes.status}`,
        details: text
      });
    }

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: text
    };
  } catch (err) {
    return json(500, { error: err.message });
  }
};

function json(statusCode, obj) {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(obj)
  };
}
