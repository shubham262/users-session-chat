"use client";

export default function ConnectionBanner({ isConnected }) {
	return (
		<div
			className={`flex items-center justify-between rounded-2xl px-4 py-3 text-sm font-medium ${
				isConnected
					? "bg-emerald-50 text-emerald-700"
					: "bg-amber-50 text-amber-700"
			}`}
		>
			<span>
				{isConnected
					? "Live updates connected."
					: "Trying to reconnect to the live room."}
			</span>
			<span className="font-semibold">{isConnected ? "Online" : "Reconnecting"}</span>
		</div>
	);
}
