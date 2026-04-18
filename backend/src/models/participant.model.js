import mongoose from "mongoose";

const participantSchema = new mongoose.Schema(
	{
		sessionId: {
			type: String,
			required: true,
			index: true,
			trim: true,
		},
		clientUserId: {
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

participantSchema.index({ sessionId: 1, clientUserId: 1 }, { unique: true });

export const Participant =
	mongoose.models.Participant ||
	mongoose.model("Participant", participantSchema);
