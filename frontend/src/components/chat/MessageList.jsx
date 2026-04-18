"use client";

import { Empty, Typography } from "antd";
import { formatMessageTime } from "@/helpers/format";

const { Text } = Typography;

export default function MessageList({ messages, currentParticipantId, scrollRef }) {
	return (
		<div
			ref={scrollRef}
			className="flex max-h-[58vh] min-h-[360px] flex-1 flex-col gap-4 overflow-y-auto rounded-[28px] bg-white px-4 py-4 shadow-[0_18px_60px_rgba(15,23,42,0.08)] sm:px-5"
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
								className={`flex max-w-full flex-col gap-2 rounded-[24px] px-4 py-3 sm:max-w-[75%] ${
									isCurrentUser
										? "bg-slate-900 text-white"
										: "bg-slate-100 text-slate-900"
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
