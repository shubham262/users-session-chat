import mongoose from "mongoose";

const sessionSchema = new mongoose.Schema(
	{
		sessionId: {
			type: String,
			required: true,
			unique: true,
			trim: true,
		},
		createdByParticipantId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "Participant",
			default: null,
		},
		createdByName: {
			type: String,
			required: true,
			trim: true,
		},
		endedAt: {
			type: Date,
			default: null,
		},
	},
	{
		timestamps: true,
	}
);

export const Session =
	mongoose.models.Session || mongoose.model("Session", sessionSchema);
