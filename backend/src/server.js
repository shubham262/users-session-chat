import http from "http";
import { handleMongoDbConnection } from "./config/index.js";
import { createApp } from "./app.js";
import { createChatGateway } from "./services/chat.gateway.js";

const PORT = 3001;

await handleMongoDbConnection();

const chatGateway = createChatGateway();
const app = createApp({
	getOnlineParticipantIds: chatGateway.getOnlineParticipantIds,
	closeSessionSockets: chatGateway.closeSessionSockets,
});
const server = http.createServer(app);

server.on("upgrade", (request, socket) => {
	if (request.url !== "/ws") {
		socket.destroy();
		return;
	}

	chatGateway.upgrade(request, socket);
});

server.listen(PORT, () => {
	console.log(`server started at port ${PORT}`);
});
