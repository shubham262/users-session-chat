import { Router } from "express";
import {
	createCreateSessionHandler,
	createEndSessionHandler,
	createGetSessionHandler,
	createJoinSessionHandler,
} from "../controllers/session.controller.js";

export const createSessionRouter = (dependencies) => {
	const router = Router();

	router.post("/", createCreateSessionHandler(dependencies));
	router.post("/join", createJoinSessionHandler(dependencies));
	router.get("/:sessionId", createGetSessionHandler(dependencies));
	router.post("/:sessionId/end", createEndSessionHandler(dependencies));

	return router;
};
