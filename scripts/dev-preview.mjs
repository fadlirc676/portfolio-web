import { createServer } from 'vite';

process.env.VITE_BACKEND_MODE = 'preview';
const server = await createServer({ server: { host: '127.0.0.1', port: 5173 } });
await server.listen();
server.printUrls();
