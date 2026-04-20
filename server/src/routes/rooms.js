import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { generateLinkCode } from '../services/roomService.js';

const router = Router();
const prisma = new PrismaClient();

router.post('/', async (req, res) => {
  const { name, hostPassword, guestPassword } = req.body;
  if (!name?.trim()) return res.status(400).json({ error: 'Room name is required' });

  const linkCode = generateLinkCode();
  const hostPasswordHash = hostPassword ? await bcrypt.hash(hostPassword, 10) : null;
  const guestPasswordHash = guestPassword ? await bcrypt.hash(guestPassword, 10) : null;

  const room = await prisma.room.create({
    data: { name: name.trim(), linkCode, hostPasswordHash, guestPasswordHash },
  });

  res.json({ linkCode: room.linkCode, name: room.name });
});

router.get('/:linkCode', async (req, res) => {
  const room = await prisma.room.findUnique({
    where: { linkCode: req.params.linkCode.toUpperCase() },
  });
  if (!room) return res.status(404).json({ error: 'Room not found' });

  res.json({
    name: room.name,
    linkCode: room.linkCode,
    requiresGuestPassword: !!room.guestPasswordHash,
    requiresHostPassword: !!room.hostPasswordHash,
  });
});

router.post('/:linkCode/verify-host', async (req, res) => {
  const { password } = req.body;
  const room = await prisma.room.findUnique({
    where: { linkCode: req.params.linkCode.toUpperCase() },
  });
  if (!room) return res.status(404).json({ error: 'Room not found' });
  if (!room.hostPasswordHash) return res.json({ valid: true });

  const valid = await bcrypt.compare(password || '', room.hostPasswordHash);
  res.json({ valid });
});

export default router;
