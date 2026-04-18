import { Message, Participant, Session } from "../models/index.js";
import {
	generateSessionId,
	sanitizeMessage,
	sanitizeName,
} from "../utils/session.js";

const buildSessionPayload = async (sessionId, currentParticipantId, onlineIds = []) => {
	const [session, participants, messages] = await Promise.all([
		Session.findOne({ sessionId, endedAt: null }).lean(),
		Participant.find({ sessionId }).sort({ createdAt: 1 }).lean(),
		Message.find({ sessionId }).sort({ createdAt: 1 }).lean(),
	]);

	if (!session) {
		return null;
	}

	const onlineSet = new Set(onlineIds.map(String));

	return {
		session: {
			id: session.sessionId,
			createdByParticipantId: session.createdByParticipantId?.toString() || null,
			createdByName: session.createdByName,
			createdAt: session.createdAt,
		},
		currentParticipantId,
		participants: participants.map((participant) => ({
			id: participant._id.toString(),
			name: participant.name,
			isOnline: onlineSet.has(participant._id.toString()),
			joinedAt: participant.createdAt,
		})),
		messages: messages.map((message) => ({
			id: message._id.toString(),
			sessionId: message.sessionId,
			participantId: message.participantId.toString(),
			senderName: message.senderName,
			content: message.content,
			createdAt: message.createdAt,
		})),
	};
};

export const createCreateSessionHandler =
	({ getOnlineParticipantIds }) =>
	async (request, response) => {
		try {
			const name = sanitizeName(request.body?.name);
			const clientUserId = String(request.body?.userId || "").trim();

			if (!name || !clientUserId) {
				return response.status(400).json({ message: "Name and user ID are required." });
			}

			let sessionId = generateSessionId();

			while (await Session.exists({ sessionId })) {
				sessionId = generateSessionId();
			}

			const participant = await Participant.create({
				sessionId,
				clientUserId,
				name,
			});

			const session = await Session.create({
				sessionId,
				createdByParticipantId: participant._id,
				createdByName: name,
			});

			const payload = await buildSessionPayload(
				session.sessionId,
				participant._id.toString(),
				getOnlineParticipantIds(session.sessionId)
			);

			return response.status(201).json(payload);
		} catch (error) {
			return response.status(500).json({ message: "Unable to create session." });
		}
	};

export const createJoinSessionHandler =
	({ getOnlineParticipantIds }) =>
	async (request, response) => {
		try {
			const name = sanitizeName(request.body?.name);
			const clientUserId = String(request.body?.userId || "").trim();
			const sessionId = String(request.body?.sessionId || "")
				.trim()
				.toUpperCase();

			if (!name || !sessionId || !clientUserId) {
				return response.status(400).json({
					message: "Name, session ID, and user ID are required.",
				});
			}

			const session = await Session.findOne({ sessionId, endedAt: null });

			if (!session) {
				return response.status(404).json({ message: "Session not found." });
			}

			const participant =
				(await Participant.findOne({ sessionId, clientUserId })) ||
				(await Participant.create({
					sessionId,
					clientUserId,
					name,
				}));

			if (participant.name !== name) {
				await Participant.updateOne({ _id: participant._id }, { name });
			}

			const payload = await buildSessionPayload(
				sessionId,
				participant._id.toString(),
				getOnlineParticipantIds(sessionId)
			);

			return response.status(200).json(payload);
		} catch (error) {
			return response.status(500).json({ message: "Unable to join session." });
		}
	};

export const createGetSessionHandler =
	({ getOnlineParticipantIds }) =>
	async (request, response) => {
		try {
			const sessionId = String(request.params?.sessionId || "")
				.trim()
				.toUpperCase();
			const clientUserId = String(
				request.header("x-session-user-id") || request.query?.userId || ""
			).trim();

			if (!sessionId || !clientUserId) {
				return response.status(400).json({
					message: "Session ID and user ID are required.",
				});
			}

			const participant = await Participant.findOne({
				sessionId,
				clientUserId,
			}).lean();

			if (!participant) {
				return response.status(404).json({ message: "Participant not found." });
			}

			const payload = await buildSessionPayload(
				sessionId,
				participant._id.toString(),
				getOnlineParticipantIds(sessionId)
			);

			if (!payload) {
				return response.status(404).json({ message: "Session not found." });
			}

			return response.status(200).json(payload);
		} catch (error) {
			return response.status(500).json({ message: "Unable to load session." });
		}
	};

export const createEndSessionHandler =
	({ closeSessionSockets }) =>
	async (request, response) => {
		try {
			const sessionId = String(request.params?.sessionId || "")
				.trim()
				.toUpperCase();
			const participantId = String(request.body?.participantId || "").trim();

			if (!sessionId || !participantId) {
				return response.status(400).json({
					message: "Session ID and participant ID are required.",
				});
			}

			const session = await Session.findOne({ sessionId, endedAt: null });

			if (!session) {
				return response.status(404).json({ message: "Session not found." });
			}

			if (session.createdByParticipantId?.toString() !== participantId) {
				return response.status(403).json({
					message: "Only the host can end the session.",
				});
			}

			await Promise.all([
				Session.updateOne({ _id: session._id }, { endedAt: new Date() }),
				Message.deleteMany({ sessionId }),
				Participant.deleteMany({ sessionId }),
			]);

			closeSessionSockets(sessionId, {
				type: "session-ended",
				payload: {
					sessionId,
				},
			});

			return response.status(200).json({ success: true });
		} catch (error) {
			return response.status(500).json({ message: "Unable to end session." });
		}
	};

export const persistMessage = async ({ sessionId, participantId, content }) => {
	const normalizedContent = sanitizeMessage(content);

	if (!normalizedContent) {
		throw new Error("Message is required.");
	}

	const [session, participant] = await Promise.all([
		Session.findOne({ sessionId, endedAt: null }).lean(),
		Participant.findOne({ _id: participantId, sessionId }).lean(),
	]);

	if (!session || !participant) {
		throw new Error("Session or participant not found.");
	}

	const message = await Message.create({
		sessionId,
		participantId,
		senderName: participant.name,
		content: normalizedContent,
	});

	return {
		id: message._id.toString(),
		sessionId: message.sessionId,
		participantId: message.participantId.toString(),
		senderName: message.senderName,
		content: message.content,
		createdAt: message.createdAt,
	};
};

export const listParticipants = async (sessionId, onlineIds = []) => {
	const participants = await Participant.find({ sessionId })
		.sort({ createdAt: 1 })
		.lean();
	const onlineSet = new Set(onlineIds.map(String));

	return participants.map((participant) => ({
		id: participant._id.toString(),
		name: participant.name,
		isOnline: onlineSet.has(participant._id.toString()),
		joinedAt: participant.createdAt,
	}));
};
