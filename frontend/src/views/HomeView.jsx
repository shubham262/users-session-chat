"use client";

import { useEffect, useRef, useState } from "react";
import { App, Modal } from "antd";
import { createSession, endSession, getSession, joinSession } from "@/helpers/api";
import { WS_URL } from "@/config/constants";
import EmptyStateCard from "@/components/chat/EmptyStateCard";
import SessionHeader from "@/components/chat/SessionHeader";
import ParticipantsPanel from "@/components/chat/ParticipantsPanel";
import MessageList from "@/components/chat/MessageList";
import Composer from "@/components/chat/Composer";
import ConnectionBanner from "@/components/chat/ConnectionBanner";

const initialFormState = {
	mode:
		typeof window !== "undefined" &&
		new URLSearchParams(window.location.search).get("sessionId")
			? "join"
			: "create",
	name: "",
	sessionId:
		typeof window !== "undefined"
			? new URLSearchParams(window.location.search).get("sessionId")?.toUpperCase() ||
				""
			: "",
};
const STORAGE_KEY = "session-chat-active-session";

export default function HomeView() {
	const { message } = App.useApp();
	const socketRef = useRef(null);
	const reconnectTimeoutRef = useRef(null);
	const scrollRef = useRef(null);
	const [formValues, setFormValues] = useState(initialFormState);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isEndingSession, setIsEndingSession] = useState(false);
	const [isSending, setIsSending] = useState(false);
	const [isConnected, setIsConnected] = useState(false);
	const [sessionData, setSessionData] = useState(null);
	const [draftMessage, setDraftMessage] = useState("");

	const currentParticipantId = sessionData?.currentParticipantId || null;
	const session = sessionData?.session || null;
	const participants = sessionData?.participants || [];
	const messages = sessionData?.messages || [];

	useEffect(() => {
		if (typeof window === "undefined") {
			return;
		}

		const rawValue = window.localStorage.getItem(STORAGE_KEY);

		if (!rawValue) {
			return;
		}

		try {
			const storedSession = JSON.parse(rawValue);

			if (!storedSession.sessionId || !storedSession.participantId) {
				return;
			}

			getSession({
				sessionId: storedSession.sessionId,
				participantId: storedSession.participantId,
			})
				.then((payload) => {
					setSessionData(payload);
					setFormValues((currentValue) => ({
						...currentValue,
						mode: "join",
						name: storedSession.name || "",
						sessionId: storedSession.sessionId,
					}));
					const nextUrl = new URL(window.location.href);
					nextUrl.searchParams.set("sessionId", storedSession.sessionId);
					window.history.replaceState({}, "", nextUrl.toString());
				})
				.catch(() => {
					window.localStorage.removeItem(STORAGE_KEY);
				});
		} catch (_error) {
			window.localStorage.removeItem(STORAGE_KEY);
		}
	}, []);

	useEffect(() => {
		if (!scrollRef.current) {
			return;
		}

		scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
	}, [sessionData]);

	function handleResetState() {
		window.clearTimeout(reconnectTimeoutRef.current);
		socketRef.current?.close();
		socketRef.current = null;
		window.localStorage.removeItem(STORAGE_KEY);
		const nextUrl = new URL(window.location.href);
		nextUrl.searchParams.delete("sessionId");
		window.history.replaceState({}, "", nextUrl.toString());
		setSessionData(null);
		setDraftMessage("");
		setIsConnected(false);
		setIsEndingSession(false);
		setIsSending(false);
		setFormValues((currentValue) => ({
			...currentValue,
			mode: "join",
		}));
	}

	useEffect(() => {
		if (!session?.id || !currentParticipantId) {
			return undefined;
		}

		let isDisposed = false;

		const connect = () => {
			const socket = new WebSocket(WS_URL);
			socketRef.current = socket;

			socket.addEventListener("open", () => {
				if (isDisposed) {
					socket.close();
					return;
				}

				setIsConnected(true);
				socket.send(
					JSON.stringify({
						type: "join-session",
						payload: {
							sessionId: session.id,
							participantId: currentParticipantId,
						},
					})
				);
			});

			socket.addEventListener("message", (event) => {
				const data = JSON.parse(event.data);

				if (data.type === "message-created") {
					setSessionData((currentValue) => {
						if (!currentValue) {
							return currentValue;
						}

						return {
							...currentValue,
							messages: [...currentValue.messages, data.payload],
						};
					});
					setIsSending(false);
					return;
				}

				if (data.type === "participants-updated") {
					setSessionData((currentValue) => {
						if (!currentValue) {
							return currentValue;
						}

						return {
							...currentValue,
							participants: data.payload.participants,
						};
					});
					return;
				}

				if (data.type === "session-ended") {
					message.info("This session has been ended by the host.");
					handleResetState();
					return;
				}

				if (data.type === "error") {
					setIsSending(false);
					message.error(data.payload?.message || "Live update failed.");
				}
			});

			socket.addEventListener("close", () => {
				setIsConnected(false);

				if (!isDisposed) {
					reconnectTimeoutRef.current = window.setTimeout(connect, 1500);
				}
			});

			socket.addEventListener("error", () => {
				setIsConnected(false);
			});
		};

		connect();

		return () => {
			isDisposed = true;
			setIsConnected(false);
			window.clearTimeout(reconnectTimeoutRef.current);
			socketRef.current?.close();
			socketRef.current = null;
		};
	}, [currentParticipantId, message, session?.id]);

	const handleFormChange = (field, value) => {
		setFormValues((currentValue) => ({
			...currentValue,
			[field]: value,
		}));
	};

	const handleCreateSession = async () => {
		setIsSubmitting(true);

		try {
			const payload = await createSession(formValues.name);
			setSessionData(payload);
			window.localStorage.setItem(
				STORAGE_KEY,
				JSON.stringify({
					sessionId: payload.session.id,
					participantId: payload.currentParticipantId,
					name: formValues.name.trim(),
				})
			);
			setFormValues((currentValue) => ({
				...currentValue,
				name: currentValue.name.trim(),
				sessionId: payload.session.id,
			}));
			const nextUrl = new URL(window.location.href);
			nextUrl.searchParams.set("sessionId", payload.session.id);
			window.history.replaceState({}, "", nextUrl.toString());
			message.success("Session created. Share the invite link to bring others in.");
		} catch (error) {
			message.error(error.message);
		} finally {
			setIsSubmitting(false);
		}
	};

	const handleJoinSession = async () => {
		setIsSubmitting(true);

		try {
			const payload = await joinSession({
				name: formValues.name,
				sessionId: formValues.sessionId,
			});
			setSessionData(payload);
			window.localStorage.setItem(
				STORAGE_KEY,
				JSON.stringify({
					sessionId: payload.session.id,
					participantId: payload.currentParticipantId,
					name: formValues.name.trim(),
				})
			);
			setFormValues((currentValue) => ({
				...currentValue,
				name: currentValue.name.trim(),
				sessionId: payload.session.id,
			}));
			const nextUrl = new URL(window.location.href);
			nextUrl.searchParams.set("sessionId", payload.session.id);
			window.history.replaceState({}, "", nextUrl.toString());
			message.success("You joined the session.");
		} catch (error) {
			message.error(error.message);
		} finally {
			setIsSubmitting(false);
		}
	};

	const handleSendMessage = async () => {
		if (!draftMessage.trim()) {
			return;
		}

		if (!socketRef.current || socketRef.current.readyState !== WebSocket.OPEN) {
			message.error("Live connection is still reconnecting.");
			return;
		}

		setIsSending(true);
		socketRef.current.send(
			JSON.stringify({
				type: "send-message",
				payload: {
					content: draftMessage,
				},
			})
		);
		setDraftMessage("");
	};

	const handleCopyInvite = async () => {
		const nextUrl = new URL(window.location.href);
		nextUrl.searchParams.set("sessionId", session.id);

		try {
			await navigator.clipboard.writeText(nextUrl.toString());
			message.success("Invite link copied.");
		} catch (_error) {
			message.error("Unable to copy the invite link.");
		}
	};

	const handleEndSession = async () => {
		const confirmed = await new Promise((resolve) => {
			Modal.confirm({
				title: "End this session?",
				content:
					"Ending the session will delete the room, participants, and all messages.",
				okText: "End session",
				okButtonProps: { danger: true },
				cancelText: "Cancel",
				onOk: () => resolve(true),
				onCancel: () => resolve(false),
			});
		});

		if (!confirmed || !session?.id || !currentParticipantId) {
			return;
		}

		setIsEndingSession(true);

		try {
			await endSession({
				sessionId: session.id,
				participantId: currentParticipantId,
			});
			message.success("Session ended.");
			handleResetState();
		} catch (error) {
			message.error(error.message);
		} finally {
			setIsEndingSession(false);
		}
	};

	useEffect(() => {
		if (!session?.id || !currentParticipantId) {
			return;
		}

		getSession({
			sessionId: session.id,
			participantId: currentParticipantId,
		})
			.then((payload) => {
				setSessionData(payload);
			})
			.catch(() => {});
	}, [currentParticipantId, session?.id]);

	if (!sessionData) {
		return (
			<div className="flex min-h-screen w-full items-center justify-center bg-[linear-gradient(180deg,#f8fafc_0%,#eef2ff_55%,#f8fafc_100%)] px-4 py-10 sm:px-6">
				<EmptyStateCard
					mode={formValues.mode}
					formValues={formValues}
					onChange={handleFormChange}
					onCreate={handleCreateSession}
					onJoin={handleJoinSession}
					isSubmitting={isSubmitting}
				/>
			</div>
		);
	}

	return (
		<div className="flex min-h-screen w-full bg-[linear-gradient(180deg,#f8fafc_0%,#eef2ff_55%,#f8fafc_100%)] px-4 py-5 sm:px-6 sm:py-6">
			<div className="mx-auto flex w-full max-w-7xl flex-col gap-5">
				<SessionHeader
					session={session}
					participants={participants}
					currentParticipantId={currentParticipantId}
					isEndingSession={isEndingSession}
					onCopyInvite={handleCopyInvite}
					onEndSession={handleEndSession}
				/>

				<div className="flex w-full flex-col gap-5 lg:flex-row">
					<div className="flex w-full lg:max-w-[320px] lg:min-w-[320px]">
						<ParticipantsPanel
							participants={participants}
							currentParticipantId={currentParticipantId}
							hostId={session.createdByParticipantId}
						/>
					</div>

					<div className="flex min-w-0 flex-1 flex-col gap-4">
						<ConnectionBanner isConnected={isConnected} />
						<MessageList
							messages={messages}
							currentParticipantId={currentParticipantId}
							scrollRef={scrollRef}
						/>
						<Composer
							value={draftMessage}
							onChange={setDraftMessage}
							onSend={handleSendMessage}
							isConnected={isConnected}
							isSending={isSending}
						/>
					</div>
				</div>
			</div>
		</div>
	);
}
