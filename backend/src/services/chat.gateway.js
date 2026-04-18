import { listParticipants, persistMessage } from "../controllers/session.controller.js";
import {
	createWebSocketAcceptValue,
	decodeWebSocketFrames,
	encodeWebSocketFrame,
} from "../utils/websocket.js";

const serializeEvent = (type, payload) =>
	encodeWebSocketFrame(JSON.stringify({ type, payload }));

const safeSend = (socket, type, payload) => {
	if (socket.destroyed || !socket.writable) {
		return;
	}

	socket.write(serializeEvent(type, payload));
};

export const createChatGateway = () => {
	const socketsBySession = new Map();
	const socketMeta = new Map();

	const getSocketsForSession = (sessionId) => socketsBySession.get(sessionId) || new Set();

	const getOnlineParticipantIds = (sessionId) =>
		Array.from(getSocketsForSession(sessionId))
			.map((socket) => socketMeta.get(socket)?.participantId)
			.filter(Boolean);

	const broadcastToSession = (sessionId, type, payload) => {
		getSocketsForSession(sessionId).forEach((socket) => {
			safeSend(socket, type, payload);
		});
	};

	const broadcastParticipants = async (sessionId) => {
		const participants = await listParticipants(
			sessionId,
			getOnlineParticipantIds(sessionId)
		);

		broadcastToSession(sessionId, "participants-updated", {
			sessionId,
			participants,
		});
	};

	const detachSocket = async (socket) => {
		const meta = socketMeta.get(socket);

		if (!meta) {
			return;
		}

		const sessionSockets = socketsBySession.get(meta.sessionId);

		if (sessionSockets) {
			sessionSockets.delete(socket);

			if (sessionSockets.size === 0) {
				socketsBySession.delete(meta.sessionId);
			}
		}

		socketMeta.delete(socket);
		await broadcastParticipants(meta.sessionId);
	};

	const handleSocketEvent = async (socket, rawPayload) => {
		try {
			const event = JSON.parse(rawPayload);

			if (event.type === "join-session") {
				const sessionId = String(event.payload?.sessionId || "")
					.trim()
					.toUpperCase();
				const participantId = String(event.payload?.participantId || "").trim();

				if (!sessionId || !participantId) {
					safeSend(socket, "error", { message: "Unable to join the live room." });
					return;
				}

				const nextSockets = socketsBySession.get(sessionId) || new Set();
				nextSockets.add(socket);
				socketsBySession.set(sessionId, nextSockets);
				socketMeta.set(socket, { sessionId, participantId });

				safeSend(socket, "joined-session", { sessionId, participantId });
				await broadcastParticipants(sessionId);
				return;
			}

			if (event.type === "send-message") {
				const meta = socketMeta.get(socket);

				if (!meta) {
					safeSend(socket, "error", { message: "Join a session before chatting." });
					return;
				}

				const message = await persistMessage({
					sessionId: meta.sessionId,
					participantId: meta.participantId,
					content: event.payload?.content,
				});

				broadcastToSession(meta.sessionId, "message-created", message);
			}
		} catch (error) {
			safeSend(socket, "error", {
				message:
					error.message === "Message is required."
						? error.message
						: "Unable to process this live update.",
			});
		}
	};

	const upgrade = (request, socket) => {
		if (request.headers.upgrade?.toLowerCase() !== "websocket") {
			socket.destroy();
			return;
		}

		const websocketKey = request.headers["sec-websocket-key"];

		if (!websocketKey) {
			socket.destroy();
			return;
		}

		const acceptValue = createWebSocketAcceptValue(websocketKey);
		const headers = [
			"HTTP/1.1 101 Switching Protocols",
			"Upgrade: websocket",
			"Connection: Upgrade",
			`Sec-WebSocket-Accept: ${acceptValue}`,
		];

		socket.write(`${headers.join("\r\n")}\r\n\r\n`);

		let bufferedData = Buffer.alloc(0);

		socket.on("data", async (chunk) => {
			bufferedData = Buffer.concat([bufferedData, chunk]);
			const { messages, remainingBuffer } = decodeWebSocketFrames(bufferedData);
			bufferedData = remainingBuffer;

			for (const message of messages) {
				if (message.type === "close") {
					socket.end();
					return;
				}

				if (message.type === "ping") {
					safeSend(socket, "pong", {});
					continue;
				}

				await handleSocketEvent(socket, message.payload);
			}
		});

		socket.on("close", () => {
			detachSocket(socket).catch(() => {});
		});

		socket.on("end", () => {
			detachSocket(socket).catch(() => {});
		});

		socket.on("error", () => {
			detachSocket(socket).catch(() => {});
		});
	};

	const closeSessionSockets = (sessionId, event) => {
		getSocketsForSession(sessionId).forEach((socket) => {
			safeSend(socket, event.type, event.payload);
			socket.end();
		});
		socketsBySession.delete(sessionId);
	};

	return {
		upgrade,
		getOnlineParticipantIds,
		closeSessionSockets,
	};
};
