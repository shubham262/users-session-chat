import express from "express";
import cors from "cors";
import { createSessionRouter } from "./routes/session.routes.js";

export const createApp = (dependencies) => {
	const app = express();

	app.use(
		cors({
			origin: "http://localhost:3000",
			credentials: true,
			allowedHeaders: ["Content-Type", "x-session-user-id"],
			exposedHeaders: ["x-session-user-id"],
		})
	);
	app.use(express.json());

	app.get("/api/health", (_request, response) => {
		response.status(200).json({ ok: true });
	});

	app.use("/api/sessions", createSessionRouter(dependencies));

	return app;
};
