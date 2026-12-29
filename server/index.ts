import { randomBytes } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { createServer } from "node:http";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { WebSocket, WebSocketServer } from "ws";
import { AVAILABLE_MAP_IDS } from "../src/data/rules.ts";
import {
  applyAction,
  createSeriesState,
  getCurrentGame,
  getCurrentStep,
  normalizeSeriesState,
  setTurnOrder,
  startNextGame,
  swapAllPicks,
  undoLastAction,
} from "../src/engine/draftEngine.ts";
import charactersData from "../src/data/characters.json";
import type {
  Character,
  MapSelection,
  SeriesState,
  Team,
} from "../src/types/draft.ts";

const DEFAULT_MAPS: MapSelection = [
  AVAILABLE_MAP_IDS[0],
  AVAILABLE_MAP_IDS[1],
  AVAILABLE_MAP_IDS[2],
];
const CHARACTER_CODES = new Set(
  (charactersData as Character[]).map((character) => character.code)
);
const DEFAULT_TEAM_NAMES: Record<Team, string> = {
  blue: "Blue Team",
  red: "Red Team",
};
const RECONNECT_GRACE_MS = 15_000;
const ROOM_STORE = join(dirname(fileURLToPath(import.meta.url)), "..", ".data", "rooms.json");

function isMapSelection(value: unknown): value is MapSelection {
  return (
    Array.isArray(value) &&
    value.length === 3 &&
    value.every(
      (map) =>
        typeof map === "string" &&
        AVAILABLE_MAP_IDS.some((availableMap) => availableMap === map)
    )
  );
}

interface RoomRecord {
  id: string;
  tokens: Record<Team, string>;
  state: SeriesState;
  teamNames: Record<Team, string>;
}

interface RoomClient {
  roomId: string;
  role: Team | "spectator";
}

interface Seat {
  socket: WebSocket | null;
  timeout?: NodeJS.Timeout;
}

const rooms = new Map<string, RoomRecord>();
const roomClients = new Map<string, Set<WebSocket>>();
const clientSessions = new WeakMap<WebSocket, RoomClient>();
const seats = new Map<string, Seat>();

function loadRooms() {
  if (!existsSync(ROOM_STORE)) return;
  const stored = JSON.parse(readFileSync(ROOM_STORE, "utf8")) as RoomRecord[];
  if (!Array.isArray(stored)) {
    throw new Error("The room store must contain an array.");
  }
  for (const room of stored) {
    if (
      typeof room.id !== "string" ||
      typeof room.tokens?.blue !== "string" ||
      typeof room.tokens?.red !== "string" ||
      !room.state ||
      !room.teamNames
    ) {
      throw new Error("The room store contains an invalid room.");
    }
    room.state = normalizeSeriesState(room.state);
    rooms.set(room.id, room);
  }
}

function persistRooms(replacement: RoomRecord) {
  const records = [...rooms.values()].filter((room) => room.id !== replacement.id);
  records.push(replacement);
  mkdirSync(dirname(ROOM_STORE), { recursive: true });
  const temporaryPath = `${ROOM_STORE}.tmp`;
  writeFileSync(temporaryPath, JSON.stringify(records), "utf8");
  renameSync(temporaryPath, ROOM_STORE);
}

function saveRoom(room: RoomRecord) {
  persistRooms(room);
  rooms.set(room.id, room);
}

function send(socket: WebSocket, message: Record<string, unknown>) {
  if (socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(message));
  }
}

function sendError(socket: WebSocket, message: string) {
  send(socket, { type: "error", message });
}

function snapshot(room: RoomRecord, role: Team | "spectator") {
  return {
    type: "snapshot",
    state: room.state,
    teamNames: room.teamNames,
    role,
  };
}

function broadcast(room: RoomRecord) {
  for (const socket of roomClients.get(room.id) ?? []) {
    const client = clientSessions.get(socket);
    if (client) send(socket, snapshot(room, client.role));
  }
}

function teamForToken(room: RoomRecord, token: unknown): Team | null {
  if (typeof token !== "string") return null;
  if (token === room.tokens.blue) return "blue";
  if (token === room.tokens.red) return "red";
  return null;
}

function seatKey(roomId: string, team: Team) {
  return `${roomId}:${team}`;
}

function acquireSeat(roomId: string, team: Team, socket: WebSocket) {
  const key = seatKey(roomId, team);
  const existing = seats.get(key);
  if (existing?.socket && existing.socket.readyState === WebSocket.OPEN) {
    return false;
  }
  if (existing?.timeout) clearTimeout(existing.timeout);
  seats.set(key, { socket });
  return true;
}

function releaseSeat(roomId: string, team: Team, socket: WebSocket) {
  const key = seatKey(roomId, team);
  const seat = seats.get(key);
  if (!seat || seat.socket !== socket) return;
  seat.socket = null;
  seat.timeout = setTimeout(() => {
    if (seats.get(key) === seat && seat.socket === null) seats.delete(key);
  }, RECONNECT_GRACE_MS);
  seat.timeout.unref();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isCodeList(value: unknown): value is number[] {
  return (
    Array.isArray(value) &&
    value.every((code) => typeof code === "number" && Number.isSafeInteger(code))
  );
}

function requireTeam(value: unknown): Team {
  if (value !== "blue" && value !== "red") {
    throw new Error("A valid team is required.");
  }
  return value;
}

function nextStateForEvent(
  room: RoomRecord,
  role: Team,
  event: Record<string, unknown>
): Pick<RoomRecord, "state" | "teamNames"> {
  switch (event.type) {
    case "action": {
      const step = getCurrentStep(room.state);
      if (!step || step.team !== role) {
        throw new Error("It is not your team's turn.");
      }
      if (typeof event.code !== "number" || !Number.isSafeInteger(event.code)) {
        throw new Error("A valid character code is required.");
      }
      if (!CHARACTER_CODES.has(event.code)) {
        throw new Error("That character code is not in the draft pool.");
      }
      return {
        state: applyAction(room.state, event.code),
        teamNames: room.teamNames,
      };
    }
    case "undo": {
      const step = getCurrentStep(room.state);
      if (!step || step.team !== role) {
        throw new Error("It is not your team's turn.");
      }
      return {
        state: undoLastAction(room.state),
        teamNames: room.teamNames,
      };
    }
    case "swap": {
      if (role !== "blue") {
        throw new Error("Only Blue can swap picks.");
      }
      return {
        state: swapAllPicks(room.state),
        teamNames: room.teamNames,
      };
    }
    case "reorderPicks": {
      const team = requireTeam(event.team);
      if (team !== role || !isCodeList(event.orderedCodes)) {
        throw new Error("You can only reorder your own team's picks.");
      }
      const orderedCodes = event.orderedCodes;
      const orderedState = setTurnOrder(room.state, team, orderedCodes);
      const game = getCurrentGame(orderedState);
      const updatedGame = {
        ...game,
        picks: { ...game.picks, [team]: [...orderedCodes] },
      };
      return {
        state: {
          ...orderedState,
          games: orderedState.games.map((item) =>
            item.game === game.game ? updatedGame : item
          ),
        },
        teamNames: room.teamNames,
      };
    }
    case "turnOrder": {
      const team = requireTeam(event.team);
      if (team !== role || !isCodeList(event.orderedCodes)) {
        throw new Error("You can only set your own team's turn order.");
      }
      const expectedPicks = getCurrentGame(room.state).picks[team];
      if (
        event.orderedCodes.length > expectedPicks.length ||
        new Set(event.orderedCodes).size !== event.orderedCodes.length ||
        !event.orderedCodes.every((code) => expectedPicks.includes(code))
      ) {
        throw new Error("Turn order must contain only unique picks from your team.");
      }
      const game = getCurrentGame(room.state);
      const updatedGame = {
        ...game,
        turnOrder: { ...game.turnOrder, [team]: [...event.orderedCodes] },
      };
      return {
        state: {
          ...room.state,
          games: room.state.games.map((item) =>
            item.game === game.game ? updatedGame : item
          ),
        },
        teamNames: room.teamNames,
      };
    }
    case "nextGame": {
      const winner = requireTeam(event.winner);
      if (getCurrentStep(room.state)) {
        throw new Error("Finish the current draft before starting the next game.");
      }
      if (room.state.currentGame >= room.state.bestOf) {
        const game = getCurrentGame(room.state);
        const finishedGame = { ...game, winner };
        return {
          state: {
            ...room.state,
            games: room.state.games.map((item) =>
              item.game === game.game ? finishedGame : item
            ),
          },
          teamNames: room.teamNames,
        };
      }
      return {
        state: startNextGame(
          room.state,
          winner,
          room.state.maps[room.state.currentGame]
        ),
        teamNames: room.teamNames,
      };
    }
    case "reset": {
      if (role !== "blue") {
        throw new Error("Only the Blue team can reset the series.");
      }
      return {
        state: createSeriesState(
          room.id,
          room.state.maps,
          room.state.bestOf
        ),
        teamNames: room.teamNames,
      };
    }
    case "setTeamName": {
      if (typeof event.name !== "string") {
        throw new Error("A valid team name is required.");
      }
      const name = event.name.trim();
      if (!name || name.length > 24) {
        throw new Error("Team names must be between 1 and 24 characters.");
      }
      return {
        state: room.state,
        teamNames: { ...room.teamNames, [role]: name },
      };
    }
    default:
      throw new Error("Unknown room event.");
  }
}

function handleMessage(socket: WebSocket, data: Buffer) {
  const client = clientSessions.get(socket);
  if (!client) return;
  const room = rooms.get(client.roomId);
  if (!room) {
    sendError(socket, "This room no longer exists.");
    return;
  }

  let event: unknown;
  try {
    event = JSON.parse(data.toString("utf8")) as unknown;
  } catch {
    sendError(socket, "The message must be valid JSON.");
    return;
  }
  if (!isRecord(event)) {
    sendError(socket, "The message must be an object.");
    return;
  }

  const role = teamForToken(room, event.teamToken);
  if (!role || role !== client.role) {
    sendError(socket, "Your team token is invalid for this connection.");
    return;
  }

  try {
    const updated = nextStateForEvent(room, role, event);
    saveRoom({ ...room, ...updated });
    broadcast(rooms.get(room.id)!);
  } catch (error) {
    sendError(
      socket,
      error instanceof Error ? error.message : "The room event could not be applied."
    );
  }
}

loadRooms();

const server = createServer((request, response) => {
  const url = new URL(request.url ?? "/", `http://${request.headers.host ?? "localhost"}`);
  if (request.method === "POST" && url.pathname === "/api/rooms") {
    let body = "";
    request.on("data", (chunk: Buffer) => {
      body += chunk.toString("utf8");
      if (body.length > 4096) {
        response.writeHead(413).end();
        request.destroy();
      }
    });
    request.on("end", () => {
      try {
        const values = body ? (JSON.parse(body) as unknown) : {};
        const blueName =
          isRecord(values) && typeof values.blueName === "string"
            ? values.blueName.trim()
            : DEFAULT_TEAM_NAMES.blue;
        const redName =
          isRecord(values) && typeof values.redName === "string"
            ? values.redName.trim()
            : DEFAULT_TEAM_NAMES.red;
        const selectedMaps = isRecord(values) ? values.maps : undefined;
        const selectedBestOf = isRecord(values) ? values.bestOf : undefined;
        if (selectedMaps !== undefined && !isMapSelection(selectedMaps)) {
          response.writeHead(400, { "content-type": "application/json" });
          response.end(JSON.stringify({ error: "Select exactly three valid maps." }));
          return;
        }
        if (
          selectedBestOf !== undefined &&
          selectedBestOf !== 1 &&
          selectedBestOf !== 3
        ) {
          response.writeHead(400, { "content-type": "application/json" });
          response.end(JSON.stringify({ error: "Series format must be best of 1 or 3." }));
          return;
        }
        const maps = selectedMaps === undefined ? DEFAULT_MAPS : selectedMaps;
        const bestOf =
          selectedBestOf === 1 || selectedBestOf === 3 ? selectedBestOf : 3;
        if (
          !blueName ||
          blueName.length > 24 ||
          !redName ||
          redName.length > 24
        ) {
          response.writeHead(400, { "content-type": "application/json" });
          response.end(JSON.stringify({ error: "Team names must be between 1 and 24 characters." }));
          return;
        }

        const id = randomBytes(8).toString("hex");
        const room: RoomRecord = {
          id,
          tokens: {
            blue: randomBytes(24).toString("base64url"),
            red: randomBytes(24).toString("base64url"),
          },
          state: createSeriesState(id, maps, bestOf),
          teamNames: {
            blue: blueName,
            red: redName,
          },
        };
        saveRoom(room);
        response.writeHead(201, { "content-type": "application/json" });
        response.end(
          JSON.stringify({
            roomId: room.id,
            tokens: room.tokens,
            state: room.state,
            teamNames: room.teamNames,
          })
        );
      } catch (error) {
        console.error("Could not create room:", error);
        response.writeHead(500, { "content-type": "application/json" });
        response.end(JSON.stringify({ error: "Could not create the room." }));
      }
    });
    return;
  }

  response.writeHead(404, { "content-type": "application/json" });
  response.end(JSON.stringify({ error: "Not found." }));
});

const webSocketServer = new WebSocketServer({ noServer: true, maxPayload: 16 * 1024 });

server.on("upgrade", (request, socket, head) => {
  const url = new URL(request.url ?? "/", `http://${request.headers.host ?? "localhost"}`);
  const room = rooms.get(url.searchParams.get("room") ?? "");
  const viewMode = url.searchParams.get("view");
  const isPublicView = viewMode === "live" || viewMode === "board";
  const token = url.searchParams.get("token");
  const role = isPublicView ? "spectator" : room && teamForToken(room, token);
  if (url.pathname !== "/ws" || !room || !role) {
    socket.write("HTTP/1.1 404 Not Found\r\n\r\n");
    socket.destroy();
    return;
  }

  webSocketServer.handleUpgrade(request, socket, head, (clientSocket) => {
    if (role !== "spectator" && !acquireSeat(room.id, role, clientSocket)) {
      clientSocket.close(4002, "This team already has an active connection.");
      return;
    }

    clientSessions.set(clientSocket, { roomId: room.id, role });
    const clients = roomClients.get(room.id) ?? new Set<WebSocket>();
    clients.add(clientSocket);
    roomClients.set(room.id, clients);
    send(clientSocket, snapshot(room, role));

    clientSocket.on("message", (data) => {
      const buffer = Array.isArray(data)
        ? Buffer.concat(data)
        : data instanceof ArrayBuffer
          ? Buffer.from(new Uint8Array(data))
          : data;
      handleMessage(clientSocket, buffer);
    });
    clientSocket.on("close", () => {
      clients.delete(clientSocket);
      if (clients.size === 0) roomClients.delete(room.id);
      if (role !== "spectator") releaseSeat(room.id, role, clientSocket);
    });
    clientSocket.on("error", (error) => {
      console.error(`WebSocket error in room ${room.id}:`, error);
    });
  });
});

const port = Number(process.env.PORT ?? 3001);
server.listen(port, "0.0.0.0", () => {
  console.log(`Draft room backend listening on port ${port}.`);
});
