import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { handler as shareProgressHandler } from './netlify/functions/share-progress.js'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Load environment variables from .env
  const env = loadEnv(mode, process.cwd(), '');

  // Propagate to process.env for backend function compatibility
  process.env.WHATSAPP_ACCESS_TOKEN = env.WHATSAPP_ACCESS_TOKEN || '';
  process.env.WHATSAPP_PHONE_NUMBER_ID = env.WHATSAPP_PHONE_NUMBER_ID || '';
  process.env.VITE_FIREBASE_API_KEY = env.VITE_FIREBASE_API_KEY || '';
  process.env.VITE_FIREBASE_PROJECT_ID = env.VITE_FIREBASE_PROJECT_ID || '';
  process.env.WHATSAPP_MOCK_MODE = env.WHATSAPP_MOCK_MODE || '';

  return {
    plugins: [
      react(),
      {
        name: 'netlify-functions-middleware',
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            const cleanUrl = req.url.split('?')[0];
            if ((cleanUrl === '/api/share-progress' || cleanUrl === '/.netlify/functions/share-progress') && req.method === 'POST') {
              let body = '';
              req.on('data', chunk => {
                body += chunk.toString();
              });
              req.on('end', async () => {
                try {
                  const event = {
                    httpMethod: 'POST',
                    body: body
                  };
                  const result = await shareProgressHandler(event);
                  res.writeHead(result.statusCode || 200, {
                    'Content-Type': 'application/json',
                    ...(result.headers || {})
                  });
                  res.end(result.body);
                } catch (err) {
                  console.error("Local API Handler Error:", err);
                  res.writeHead(500, { 'Content-Type': 'application/json' });
                  res.end(JSON.stringify({ error: "Internal Server Error in local dev api handler" }));
                }
              });
            } else {
              next();
            }
          });
        }
      }
    ],
  };
})
