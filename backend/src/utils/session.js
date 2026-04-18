const SESSION_ID_LENGTH = 8;
const SESSION_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export const sanitizeName = (value = "") =>
	value.trim().replace(/\s+/g, " ").slice(0, 40);

export const sanitizeMessage = (value = "") =>
	value.trim().replace(/\s+/g, " ").slice(0, 1000);

export const generateSessionId = () => {
	let nextValue = "";

	for (let index = 0; index < SESSION_ID_LENGTH; index += 1) {
		const randomIndex = Math.floor(Math.random() * SESSION_ALPHABET.length);
		nextValue += SESSION_ALPHABET[randomIndex];
	}

	return nextValue;
};
