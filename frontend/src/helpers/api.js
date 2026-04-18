import { API_BASE_URL } from "@/config/constants";

const request = async (path, options = {}) => {
	const { headers: incomingHeaders, ...rest } = options;
	const response = await fetch(`${API_BASE_URL}${path}`, {
		headers: {
			"Content-Type": "application/json",
			...(incomingHeaders || {}),
		},
		cache: "no-store",
		...rest,
	});

	const payload = await response.json().catch(() => ({}));

	if (!response.ok) {
		throw new Error(payload.message || "Something went wrong.");
	}

	return payload;
};

export const createSession = ({ name, userId }) =>
	request("/api/sessions", {
		method: "POST",
		body: JSON.stringify({ name, userId }),
	});

export const joinSession = ({ name, sessionId, userId }) =>
	request("/api/sessions/join", {
		method: "POST",
		body: JSON.stringify({ name, sessionId, userId }),
	});

export const getSession = ({ sessionId, userId }) =>
	request(`/api/sessions/${sessionId}`, {
		headers: {
			"x-session-user-id": userId,
		},
	});

export const endSession = ({ sessionId, participantId }) =>
	request(`/api/sessions/${sessionId}/end`, {
		method: "POST",
		body: JSON.stringify({ participantId }),
	});
