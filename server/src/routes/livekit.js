import { Router } from 'express';
import { generateLiveKitToken } from '../services/livekitService.js';

const router = Router();

router.post('/token', async (req, res) => {
  const { roomName, participantName, isHost } = req.body;
  if (!roomName || !participantName) {
    return res.status(400).json({ error: 'roomName and participantName are required' });
  }

  try {
    const token = await generateLiveKitToken(roomName, participantName, !!isHost);
    res.json({ token, livekitUrl: process.env.LIVEKIT_URL });
  } catch (err) {
    console.error('Token generation error:', err);
    res.status(500).json({ error: 'Failed to generate token' });
  }
});

export default router;
