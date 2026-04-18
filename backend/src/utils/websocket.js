import crypto from "crypto";

const WS_MAGIC_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";

export const createWebSocketAcceptValue = (key) =>
	crypto.createHash("sha1").update(`${key}${WS_MAGIC_GUID}`).digest("base64");

export const encodeWebSocketFrame = (payload) => {
	const messageBuffer = Buffer.from(payload);
	const payloadLength = messageBuffer.length;

	if (payloadLength < 126) {
		return Buffer.concat([
			Buffer.from([0x81, payloadLength]),
			messageBuffer,
		]);
	}

	if (payloadLength < 65536) {
		const header = Buffer.alloc(4);
		header[0] = 0x81;
		header[1] = 126;
		header.writeUInt16BE(payloadLength, 2);

		return Buffer.concat([header, messageBuffer]);
	}

	const header = Buffer.alloc(10);
	header[0] = 0x81;
	header[1] = 127;
	header.writeBigUInt64BE(BigInt(payloadLength), 2);

	return Buffer.concat([header, messageBuffer]);
};

export const decodeWebSocketFrames = (buffer) => {
	const messages = [];
	let offset = 0;

	while (offset + 2 <= buffer.length) {
		const firstByte = buffer[offset];
		const secondByte = buffer[offset + 1];
		const opcode = firstByte & 0x0f;
		const isMasked = (secondByte & 0x80) === 0x80;
		let payloadLength = secondByte & 0x7f;
		let headerLength = 2;

		if (payloadLength === 126) {
			if (offset + 4 > buffer.length) {
				break;
			}

			payloadLength = buffer.readUInt16BE(offset + 2);
			headerLength = 4;
		} else if (payloadLength === 127) {
			if (offset + 10 > buffer.length) {
				break;
			}

			payloadLength = Number(buffer.readBigUInt64BE(offset + 2));
			headerLength = 10;
		}

		const maskLength = isMasked ? 4 : 0;
		const frameLength = headerLength + maskLength + payloadLength;

		if (offset + frameLength > buffer.length) {
			break;
		}

		if (opcode === 0x8) {
			messages.push({ type: "close" });
			offset += frameLength;
			continue;
		}

		if (opcode === 0x9) {
			messages.push({ type: "ping" });
			offset += frameLength;
			continue;
		}

		if (opcode !== 0x1) {
			offset += frameLength;
			continue;
		}

		let payload = buffer.subarray(
			offset + headerLength + maskLength,
			offset + frameLength
		);

		if (isMasked) {
			const maskingKey = buffer.subarray(
				offset + headerLength,
				offset + headerLength + 4
			);
			const unmaskedPayload = Buffer.alloc(payloadLength);

			for (let index = 0; index < payloadLength; index += 1) {
				unmaskedPayload[index] = payload[index] ^ maskingKey[index % 4];
			}

			payload = unmaskedPayload;
		}

		messages.push({ type: "message", payload: payload.toString("utf8") });
		offset += frameLength;
	}

	return {
		messages,
		remainingBuffer: buffer.subarray(offset),
	};
};
