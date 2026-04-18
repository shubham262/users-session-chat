import mongoose from "mongoose";

export const handleMongoDbConnection = async () => {
	try {
		await mongoose.connect("mongodb://127.0.0.1:27017/realtimechat");
		console.log("mongodb connection successfull");
	} catch (error) {
		console.log("error==>", error);
	}
};
