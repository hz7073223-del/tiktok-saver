const express = require('express');
const path = require('path');
const { Readable } = require('stream');

const app = express();
const PORT = process.env.PORT || 3000;
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.post('/api/download', async (req, res) => {
  const { url } = req.body;

  if (!url || !url.includes('tiktok.com')) {
    return res.status(400).json({ error: 'Please enter a valid TikTok link.' });
  }

  try {
    const apiUrl = 'https://' + 'www.' + 'tikwm.com' + '/api/';
    const apiResponse = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ url: url, hd: '1' })
    });

    const data = await apiResponse.json();

    if (data.code !== 0 || !data.data) {
      return res.status(400).json({ error: 'Could not fetch video. Make sure the account is public.' });
    }

    // Use standard MP4 (data.data.play) so video plays on all browsers & phones
    const rawVideo = data.data.play || data.data.hdplay;
    const rawMusic = data.data.music;

    res.json({
      title: data.data.title || 'TikTok Video',
      cover: data.data.cover,
      author: data.data.author?.nickname || 'Creator',
      videoUrl: `/api/save?type=mp4&file=${encodeURIComponent(rawVideo)}`,
      musicUrl: `/api/save?type=mp3&file=${encodeURIComponent(rawMusic)}`
    });
  } catch (err) {
    res.status(500).json({ error: 'Server error while fetching video. Try again.' });
  }
});

// Forces instant download instead of opening a new tab
app.get('/api/save', async (req, res) => {
  const { file, type } = req.query;
  if (!file) return res.status(400).send('Missing file URL');

  try {
    const mediaRes = await fetch(file);
    const filename = type === 'mp3' ? 'tiktok-audio.mp3' : 'tiktok-video.mp4';
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Type', type === 'mp3' ? 'audio/mpeg' : 'video/mp4');

    Readable.fromWeb(mediaRes.body).pipe(res);
  } catch (err) {
    res.status(500).send('Failed to download file.');
  }
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
