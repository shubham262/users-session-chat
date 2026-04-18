"use client";

import { Empty, Typography } from "antd";
import { formatMessageTime } from "@/helpers/format";

const { Text } = Typography;

export default function MessageList({ messages, currentParticipantId, scrollRef }) {
	return (
		<div
			ref={scrollRef}
			className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto rounded-[28px] bg-white/90 px-4 py-4 shadow-[0_18px_60px_rgba(15,23,42,0.06)] backdrop-blur sm:px-5"
		>
			{messages.length === 0 ? (
				<div className="flex flex-1 items-center justify-center">
					<Empty description="No messages yet. Start the conversation." />
				</div>
			) : (
				messages.map((message) => {
					const isCurrentUser = message.participantId === currentParticipantId;

					return (
						<div
							key={message.id}
							className={`flex w-full ${isCurrentUser ? "justify-end" : "justify-start"}`}
						>
							<div
								className={`flex max-w-full flex-col gap-2 rounded-[22px] px-4 py-3 sm:max-w-[72%] ${
									isCurrentUser
										? "bg-slate-900 text-white shadow-[0_10px_30px_rgba(15,23,42,0.18)]"
										: "bg-slate-50 text-slate-900 ring-1 ring-slate-200/70"
								}`}
							>
								<div className="flex items-center gap-2">
									<Text
										className={`text-xs font-semibold uppercase tracking-[0.16em] ${
											isCurrentUser ? "!text-slate-300" : "!text-slate-500"
										}`}
									>
										{isCurrentUser ? "You" : message.senderName}
									</Text>
									<Text
										className={`text-xs ${isCurrentUser ? "!text-slate-400" : "!text-slate-500"}`}
									>
										{formatMessageTime(message.createdAt)}
									</Text>
								</div>
								<Text
									className={`!m-0 !whitespace-pre-wrap !text-sm !leading-7 ${
										isCurrentUser ? "!text-white" : "!text-slate-800"
									}`}
								>
									{message.content}
								</Text>
							</div>
						</div>
					);
				})
			)}
		</div>
	);
}
