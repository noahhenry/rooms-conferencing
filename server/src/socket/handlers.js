import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

export function registerSocketHandlers(io) {
  io.on('connection', (socket) => {
    socket.on('host:join-room', ({ linkCode }) => {
      socket.join(`host:${linkCode}`);
      socket.data.linkCode = linkCode;
      socket.data.role = 'host';
    });

    socket.on('conference:joined', ({ linkCode, identity }) => {
      socket.join(`conference:${linkCode}`);
      socket.data.linkCode = linkCode;
      socket.data.identity = identity;
    });

    socket.on('host:end-room', ({ linkCode }) => {
      io.to(`conference:${linkCode}`).emit('room:ended');
    });

    socket.on('host:kick-participant', async ({ identity, linkCode }) => {
      const sockets = await io.in(`conference:${linkCode}`).fetchSockets();
      const target = sockets.find((s) => s.data.identity === identity);
      if (target) target.emit('participant:kicked');
    });

    socket.on('host:get-queue', async ({ linkCode }) => {
      const guests = await getWaitingGuests(linkCode);
      socket.emit('queue:update', { guests });
    });

    socket.on('guest:request-join', async ({ linkCode, name, password }) => {
      try {
        const room = await prisma.room.findUnique({
          where: { linkCode: linkCode.toUpperCase() },
        });

        if (!room) {
          socket.emit('error', { message: 'Room not found' });
          return;
        }

        if (room.guestPasswordHash) {
          const valid = await bcrypt.compare(password || '', room.guestPasswordHash);
          if (!valid) {
            socket.emit('error', { message: 'Incorrect password' });
            return;
          }
        }

        const guest = await prisma.roomGuest.create({
          data: { name: name.trim(), socketId: socket.id, roomId: room.id },
        });

        socket.data.guestId = guest.id;
        socket.data.guestName = guest.name;
        socket.data.linkCode = room.linkCode;
        socket.data.role = 'guest';
        socket.join(`waiting:${room.linkCode}`);

        socket.emit('guest:joined-waiting', { guestId: guest.id, name: guest.name });

        const guests = await getWaitingGuests(room.linkCode);
        io.to(`host:${room.linkCode}`).emit('queue:update', { guests });
      } catch (err) {
        console.error('guest:request-join error:', err);
        socket.emit('error', { message: 'Failed to join room' });
      }
    });

    socket.on('host:admit-guest', async ({ guestId, linkCode }) => {
      try {
        const guest = await prisma.roomGuest.findUnique({ where: { id: guestId } });
        if (!guest) return;

        await prisma.roomGuest.delete({ where: { id: guestId } });

        if (guest.socketId) {
          io.to(guest.socketId).emit('guest:admitted', { name: guest.name });
        }

        const guests = await getWaitingGuests(linkCode);
        io.to(`host:${linkCode}`).emit('queue:update', { guests });
      } catch (err) {
        console.error('host:admit-guest error:', err);
      }
    });

    socket.on('host:remove-guest', async ({ guestId, linkCode }) => {
      try {
        const guest = await prisma.roomGuest.findUnique({ where: { id: guestId } });
        if (!guest) return;

        await prisma.roomGuest.delete({ where: { id: guestId } });

        if (guest.socketId) {
          io.to(guest.socketId).emit('guest:removed', {
            message: 'You have been removed from the room.',
          });
        }

        const guests = await getWaitingGuests(linkCode);
        io.to(`host:${linkCode}`).emit('queue:update', { guests });
      } catch (err) {
        console.error('host:remove-guest error:', err);
      }
    });

    socket.on('disconnect', async () => {
      if (socket.data.role === 'host' && socket.data.linkCode) {
        io.to(`conference:${socket.data.linkCode}`).emit('room:ended');
      }

      if (socket.data.role === 'guest' && socket.data.guestId) {
        try {
          await prisma.roomGuest.delete({ where: { id: socket.data.guestId } });
          const guests = await getWaitingGuests(socket.data.linkCode);
          io.to(`host:${socket.data.linkCode}`).emit('queue:update', { guests });
        } catch {
          // guest was already admitted or removed — no action needed
        }
      }
    });
  });
}

async function getWaitingGuests(linkCode) {
  const room = await prisma.room.findUnique({
    where: { linkCode },
    include: { guests: { orderBy: { createdAt: 'asc' } } },
  });
  return room?.guests ?? [];
}
