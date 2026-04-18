import express from "express";
import cors from "cors";
import { handleMongoDbConnection } from "./src/config/index.js";
const app = express();
await handleMongoDbConnection();
app.use(cors());
app.use(express.json());
app.listen(3001, () => {
	console.log("server started at port 3001");
});
