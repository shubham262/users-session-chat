import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
	{
		sessionId: {
			type: String,
			required: true,
			index: true,
			trim: true,
		},
		participantId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "Participant",
			required: true,
		},
		senderName: {
			type: String,
			required: true,
			trim: true,
		},
		content: {
			type: String,
			required: true,
			trim: true,
		},
	},
	{
		timestamps: true,
	}
);

export const Message =
	mongoose.models.Message || mongoose.model("Message", messageSchema);
