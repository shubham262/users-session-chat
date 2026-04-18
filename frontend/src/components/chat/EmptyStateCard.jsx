"use client";

import { Button, Card, Input, Typography } from "antd";

const { Paragraph, Title, Text } = Typography;

export default function EmptyStateCard({
	mode,
	formValues,
	onChange,
	onCreate,
	onJoin,
	isSubmitting,
}) {
	return (
		<Card className="w-full max-w-5xl rounded-[32px] border-0 bg-white/90 shadow-[0_24px_80px_rgba(15,23,42,0.08)] backdrop-blur">
			<div className="flex w-full flex-col gap-8 p-2 lg:flex-row lg:gap-10">
				<div className="relative flex flex-1 flex-col gap-5 overflow-hidden rounded-[28px] bg-[radial-gradient(circle_at_top,#e0f2fe_0%,#eef2ff_35%,#ffffff_78%)] px-7 py-8 text-slate-900 ring-1 ring-slate-200/60">
					<div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-sky-200/40 blur-3xl" />
					<div className="pointer-events-none absolute -left-24 -bottom-24 h-64 w-64 rounded-full bg-indigo-200/40 blur-3xl" />
					<Text className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">
						Realtime Session Chat
					</Text>
					<div className="flex flex-col gap-3">
						<Title level={1} className="!m-0 !text-4xl !leading-tight !text-slate-900">
							Start a shared room in seconds.
						</Title>
						<Paragraph className="!m-0 !text-base !leading-7 !text-slate-600">
							Create a session, share the invite link, and chat live with message
							history that stays on refresh.
						</Paragraph>
					</div>
					<div className="flex flex-col gap-3 rounded-[24px] bg-white/70 p-5 ring-1 ring-slate-200/60">
						<Text className="text-sm font-medium text-slate-900">
							What this supports
						</Text>
						<Text className="text-sm text-slate-600">
							Live messages, clear sender identity, shareable session links, and
							host-controlled session ending.
						</Text>
					</div>
				</div>

				<div className="flex flex-1 flex-col gap-6 px-3 py-4 sm:px-5 sm:py-6">
					<div className="flex flex-col gap-3">
						<Text className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
							Enter Chat
						</Text>
						<Title level={2} className="!m-0 !text-3xl !leading-tight !text-slate-900">
							{mode === "create" ? "Create a new session" : "Join an existing session"}
						</Title>
						<Paragraph className="!m-0 !text-base !leading-7 !text-slate-500">
							Name is required in both flows so everyone can see who is speaking.
						</Paragraph>
					</div>

					<div className="flex flex-wrap gap-3">
						<Button
							type={mode === "create" ? "primary" : "default"}
							size="large"
							onClick={() => onChange("mode", "create")}
							className="!h-11 !rounded-full !px-6"
						>
							Create session
						</Button>
						<Button
							type={mode === "join" ? "primary" : "default"}
							size="large"
							onClick={() => onChange("mode", "join")}
							className="!h-11 !rounded-full !px-6"
						>
							Join session
						</Button>
					</div>

					<div className="flex flex-col gap-4">
						<div className="flex flex-col gap-2">
							<Text className="text-sm font-medium text-slate-700">Your name</Text>
							<Input
								size="large"
								placeholder="Enter your name"
								value={formValues.name}
								onChange={(event) => onChange("name", event.target.value)}
								className="!h-12 !rounded-2xl"
							/>
						</div>

						{mode === "join" ? (
							<div className="flex flex-col gap-2">
								<Text className="text-sm font-medium text-slate-700">
									Session ID
								</Text>
								<Input
									size="large"
									placeholder="Paste session ID"
									value={formValues.sessionId}
									onChange={(event) => onChange("sessionId", event.target.value.toUpperCase())}
									className="!h-12 !rounded-2xl uppercase"
								/>
							</div>
						) : null}
					</div>

					<Button
						type="primary"
						size="large"
						loading={isSubmitting}
						onClick={mode === "create" ? onCreate : onJoin}
						className="!mt-2 !h-12 !rounded-2xl !bg-slate-950 !font-semibold !shadow-[0_12px_30px_rgba(15,23,42,0.22)]"
					>
						{mode === "create" ? "Create and enter chat" : "Join chat"}
					</Button>
				</div>
			</div>
		</Card>
	);
}
