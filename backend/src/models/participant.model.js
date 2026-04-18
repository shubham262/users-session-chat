import mongoose from "mongoose";

const participantSchema = new mongoose.Schema(
	{
		sessionId: {
			type: String,
			required: true,
			index: true,
			trim: true,
		},
		name: {
			type: String,
			required: true,
			trim: true,
		},
	},
	{
		timestamps: true,
	}
);

export const Participant =
	mongoose.models.Participant ||
	mongoose.model("Participant", participantSchema);
