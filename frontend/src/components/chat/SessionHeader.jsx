"use client";

import { Button, Tag, Typography } from "antd";
import { formatSessionDate } from "@/helpers/format";

const { Text, Title } = Typography;

export default function SessionHeader({
	session,
	participants,
	currentParticipantId,
	isEndingSession,
	onCopyInvite,
	onEndSession,
}) {
	const hostId = session?.createdByParticipantId;
	const onlineCount = participants.filter((participant) => participant.isOnline).length;
	const participantCount = participants.length;
	const isHost = currentParticipantId === hostId;

	return (
		<div className="flex w-full flex-col gap-4 rounded-[28px] bg-white/90 px-5 py-5 shadow-[0_18px_60px_rgba(15,23,42,0.06)] backdrop-blur sm:px-6">
			<div className="flex w-full flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
				<div className="flex flex-1 flex-col gap-3">
					<div className="flex flex-wrap items-center gap-3">
						<Tag className="!m-0 !rounded-full !border-0 !bg-slate-100 !px-3 !py-1 !text-xs !font-semibold !uppercase !tracking-[0.18em] !text-slate-600">
							Session {session.id}
						</Tag>
						<Tag className="!m-0 !rounded-full !border-0 !bg-emerald-50 !px-3 !py-1 !text-xs !font-semibold !text-emerald-600">
							{onlineCount} online
						</Tag>
						<Tag className="!m-0 !rounded-full !border-0 !bg-sky-50 !px-3 !py-1 !text-xs !font-semibold !text-sky-600">
							{participantCount} participants
						</Tag>
					</div>
					<div className="flex flex-col gap-1">
						<Title level={2} className="!m-0 !text-[22px] !leading-tight !text-slate-900 sm:!text-2xl">
							Shared session with live updates
						</Title>
						<Text className="text-sm text-slate-500">
							Created by {session.createdByName} on {formatSessionDate(session.createdAt)}
						</Text>
					</div>
				</div>

				<div className="flex flex-wrap gap-3">
					<Button
						size="large"
						onClick={onCopyInvite}
						className="!h-11 !rounded-full !border-slate-200 !px-5"
					>
						Copy invite link
					</Button>
					{isHost ? (
						<Button
							danger
							size="large"
							loading={isEndingSession}
							onClick={onEndSession}
							className="!h-11 !rounded-full !px-5"
						>
							End session
						</Button>
					) : null}
				</div>
			</div>
		</div>
	);
}
