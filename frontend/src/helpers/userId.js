const STORAGE_KEY = "session-chat-user-id";

export const getOrCreateUserId = () => {
	if (typeof window === "undefined") {
		return null;
	}

	const existing = window.localStorage.getItem(STORAGE_KEY);

	if (existing && existing.trim()) {
		return existing.trim();
	}

	const nextValue = `uid_${Date.now()}_${Math.random().toString(16).slice(2)}`;
	window.localStorage.setItem(STORAGE_KEY, nextValue);
	return nextValue;
};

