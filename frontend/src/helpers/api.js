import { API_BASE_URL } from "@/config/constants";

const request = async (path, options = {}) => {
	const response = await fetch(`${API_BASE_URL}${path}`, {
		headers: {
			"Content-Type": "application/json",
		},
		cache: "no-store",
		...options,
	});

	const payload = await response.json().catch(() => ({}));

	if (!response.ok) {
		throw new Error(payload.message || "Something went wrong.");
	}

	return payload;
};

export const createSession = (name) =>
	request("/api/sessions", {
		method: "POST",
		body: JSON.stringify({ name }),
	});

export const joinSession = ({ name, sessionId }) =>
	request("/api/sessions/join", {
		method: "POST",
		body: JSON.stringify({ name, sessionId }),
	});

export const getSession = ({ sessionId, participantId }) =>
	request(`/api/sessions/${sessionId}?participantId=${participantId}`);

export const endSession = ({ sessionId, participantId }) =>
	request(`/api/sessions/${sessionId}/end`, {
		method: "POST",
		body: JSON.stringify({ participantId }),
	});
