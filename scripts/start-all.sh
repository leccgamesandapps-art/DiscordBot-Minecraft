#!/bin/sh
# Start both the backend API and the Discord bot.
cd /workspace

# Start backend on 127.0.0.1:8080
npm run start:backend &
BACKEND_PID=$!

# Start Discord bot
npm start &
BOT_PID=$!

# Wait for both
wait $BACKEND_PID $BOT_PID
