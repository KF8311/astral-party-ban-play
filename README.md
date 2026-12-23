# Astral Party BP Draft

## Run locally

Run the app and room server together:

```sh
bun run dev
```

This starts the room server and Vite, with the Vite proxy forwarding API and WebSocket traffic to port 3001. Open Vite's LAN URL on each PC. If you need separate terminals, run `bun run server` and `bun run dev:vite`. Create a room in the app, then share its Blue or Red team link with the captains, its `?room=<id>` draft-board link for read-only viewers, and its `?view=live` link for the public live display.

Room state and private team tokens are stored in `.data/rooms.json` on the server. Keep that file private and back it up if room state must survive server replacement. Only one active connection is allowed per team; a disconnected seat can reconnect for 15 seconds.

For deployment, serve the frontend and proxy `/api` and `/ws` to the Node room server on the same origin. Use HTTPS outside a trusted LAN. The public Live link needs only the room ID; team links contain a private token in the URL fragment.
