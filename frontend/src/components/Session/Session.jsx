"use client";

import { message, Button, Input, Modal, Typography } from "antd";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";

import { endSession, getSession, joinSession } from "@/helpers/api";
import { getOrCreateUserId } from "@/helpers/userId";
import { WS_URL } from "@/config/constants";

import SessionHeader from "@/components/chat/SessionHeader";
import ParticipantsPanel from "@/components/chat/ParticipantsPanel";
import MessageList from "@/components/chat/MessageList";
import Composer from "@/components/chat/Composer";
import ConnectionBanner from "@/components/chat/ConnectionBanner";

const { Text, Title } = Typography;

export default function Session({}) {
  const { sessionId } = useParams();
  const router = useRouter();

  const socketRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);
  const scrollRef = useRef(null);

  const [state, setState] = useState({
    isLoading: true,
    needsJoin: false,
    joinName: "",
    isJoining: false,
    error: "",
    isEndingSession: false,
    isSending: false,
    isConnected: false,
    sessionData: null,
    draftMessage: "",
  });

  const currentParticipantId = state.sessionData?.currentParticipantId || null;
  const session = state.sessionData?.session || null;
  const participants = state.sessionData?.participants || [];
  const messages = state.sessionData?.messages || [];

  const normalizedSessionId = useMemo(
    () =>
      String(sessionId || "")
        .trim()
        .toUpperCase(),
    [sessionId],
  );

  const resetLiveConnection = useCallback(() => {
    window.clearTimeout(reconnectTimeoutRef.current);
    socketRef.current?.close();
    socketRef.current = null;
  }, []);

  const loadSession = useCallback(async () => {
    if (!normalizedSessionId) {
      return;
    }

    await Promise.resolve();
    setState((prev) => ({
      ...prev,
      isLoading: true,
      needsJoin: false,
      error: "",
    }));

    try {
      const userId = getOrCreateUserId();
      const payload = await getSession({
        sessionId: normalizedSessionId,
        userId,
      });
      setState((prev) => ({ ...prev, sessionData: payload, isLoading: false }));
    } catch (error) {
      const maybeNotJoined =
        typeof error?.message === "string" &&
        (error.message.toLowerCase().includes("participant not found") ||
          error.message.toLowerCase().includes("user id"));

      if (maybeNotJoined) {
        setState((prev) => ({ ...prev, isLoading: false, needsJoin: true }));
        return;
      }

      setState((prev) => ({
        ...prev,
        isLoading: false,
        error: error?.message || "Unable to load this session.",
      }));
      message.error(error?.message || "Unable to load this session.");
    }
  }, [message, normalizedSessionId]);

  useEffect(() => {
    loadSession();

    return () => {
      resetLiveConnection();
    };
  }, [loadSession, resetLiveConnection]);

  useEffect(() => {
    if (!scrollRef.current) {
      return;
    }

    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [state.sessionData]);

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

        setState((prev) => ({ ...prev, isConnected: true }));
        socket.send(
          JSON.stringify({
            type: "join-session",
            payload: {
              sessionId: session.id,
              participantId: currentParticipantId,
            },
          }),
        );
      });

      socket.addEventListener("message", (event) => {
        const data = JSON.parse(event.data);

        if (data.type === "message-created") {
          setState((prev) => {
            if (!prev.sessionData) {
              return prev;
            }

            return {
              ...prev,
              isSending: false,
              sessionData: {
                ...prev.sessionData,
                messages: [...prev.sessionData.messages, data.payload],
              },
            };
          });
          return;
        }

        if (data.type === "participants-updated") {
          setState((prev) => {
            if (!prev.sessionData) {
              return prev;
            }

            return {
              ...prev,
              sessionData: {
                ...prev.sessionData,
                participants: data.payload.participants,
              },
            };
          });
          return;
        }

        if (data.type === "session-ended") {
          message.info("This session has been ended by the host.");
          resetLiveConnection();
          router.push("/");
          return;
        }

        if (data.type === "error") {
          setState((prev) => ({ ...prev, isSending: false }));
          message.error(data.payload?.message || "Live update failed.");
        }
      });

      socket.addEventListener("close", () => {
        setState((prev) => ({ ...prev, isConnected: false }));

        if (!isDisposed) {
          reconnectTimeoutRef.current = window.setTimeout(connect, 1500);
        }
      });

      socket.addEventListener("error", () => {
        setState((prev) => ({ ...prev, isConnected: false }));
      });
    };

    connect();

    return () => {
      isDisposed = true;
      setState((prev) => ({ ...prev, isConnected: false }));
      resetLiveConnection();
    };
  }, [currentParticipantId, message, resetLiveConnection, router, session?.id]);

  const handleCopyInvite = useCallback(async () => {
    if (!session?.id) {
      return;
    }

    const inviteUrl = `${window.location.origin}/session/${session.id}`;

    try {
      await navigator.clipboard.writeText(inviteUrl);
      message.success("Invite link copied.");
    } catch (_error) {
      message.error("Unable to copy the invite link.");
    }
  }, [message, session?.id]);

  const handleSendMessage = useCallback(() => {
    const draft = state.draftMessage.trim();

    if (!draft) {
      return;
    }

    if (!socketRef.current || socketRef.current.readyState !== WebSocket.OPEN) {
      message.error("Live connection is still reconnecting.");
      return;
    }

    setState((prev) => ({ ...prev, isSending: true }));
    socketRef.current.send(
      JSON.stringify({
        type: "send-message",
        payload: {
          content: draft,
        },
      }),
    );
    setState((prev) => ({ ...prev, draftMessage: "" }));
  }, [message, state.draftMessage]);

  const handleEndSession = useCallback(async () => {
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

    setState((prev) => ({ ...prev, isEndingSession: true }));

    try {
      await endSession({
        sessionId: session.id,
        participantId: currentParticipantId,
      });
      message.success("Session ended.");
      resetLiveConnection();
      router.push("/");
    } catch (error) {
      message.error(error.message);
    } finally {
      setState((prev) => ({ ...prev, isEndingSession: false }));
    }
  }, [currentParticipantId, message, resetLiveConnection, router, session?.id]);

  const handleDraftChange = useCallback((value) => {
    setState((prev) => ({ ...prev, draftMessage: value }));
  }, []);

  const handleJoinNameChange = useCallback((event) => {
    const value = event.target.value;
    setState((prev) => ({ ...prev, joinName: value }));
  }, []);

  const handleJoinExisting = useCallback(async () => {
    if (!normalizedSessionId) {
      return;
    }

    const name = state.joinName.trim();

    if (!name) {
      return message.error("Please enter your name to join.");
    }

    setState((prev) => ({ ...prev, isJoining: true }));

    try {
      const userId = getOrCreateUserId();
      await joinSession({ name, sessionId: normalizedSessionId, userId });
      await loadSession();
      message.success("Joined the session.");
    } catch (error) {
      message.error(error.message);
    } finally {
      setState((prev) => ({ ...prev, isJoining: false }));
    }
  }, [loadSession, message, normalizedSessionId, state.joinName]);

  if (state.isLoading || !state.sessionData) {
    if (!state.isLoading && state.needsJoin) {
      return (
        <div className="flex min-h-screen w-full items-center justify-center bg-[linear-gradient(180deg,#f8fafc_0%,#eef2ff_55%,#f8fafc_100%)] px-4 py-10 sm:px-6">
          <div className="w-full max-w-xl rounded-[32px] bg-white px-6 py-10 shadow-[0_24px_80px_rgba(15,23,42,0.08)]">
            <div className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">
              Session Chat
            </div>
            <Title level={2} className="mt-3! mb-1! text-2xl! text-slate-900!">
              Join session {normalizedSessionId}
            </Title>
            <Text className="text-sm text-slate-500">
              Enter your name once. After that, refresh keeps you in.
            </Text>

            <div className="mt-6 flex flex-col gap-3">
              <div className="flex flex-col gap-2">
                <Text className="text-sm font-medium text-slate-700">
                  Your name
                </Text>
                <Input
                  size="large"
                  placeholder="Enter your name"
                  value={state.joinName}
                  onChange={handleJoinNameChange}
                  onPressEnter={handleJoinExisting}
                  className="h-12! rounded-2xl!"
                />
              </div>

              <Button
                type="primary"
                size="large"
                loading={state.isJoining}
                onClick={handleJoinExisting}
                className="mt-2! h-12! rounded-2xl! bg-slate-950! font-semibold! shadow-none!"
              >
                Join and enter chat
              </Button>

              <Button
                size="large"
                onClick={() => router.push("/")}
                className="h-12! rounded-2xl!"
              >
                Back
              </Button>
            </div>
          </div>
        </div>
      );
    }

    if (!state.isLoading && state.error) {
      return (
        <div className="flex min-h-screen w-full items-center justify-center bg-[linear-gradient(180deg,#f8fafc_0%,#eef2ff_55%,#f8fafc_100%)] px-4 py-10 sm:px-6">
          <div className="w-full max-w-xl rounded-[32px] bg-white px-6 py-10 shadow-[0_24px_80px_rgba(15,23,42,0.08)]">
            <div className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">
              Session Chat
            </div>
            <Title level={2} className="mt-3! mb-1! text-2xl! text-slate-900!">
              Couldn&apos;t load the session
            </Title>
            <Text className="text-sm text-slate-500">{state.error}</Text>

            <div className="mt-6 flex flex-col gap-3">
              <Button
                type="primary"
                size="large"
                onClick={loadSession}
                className="h-12! rounded-2xl! bg-slate-950! font-semibold! shadow-none!"
              >
                Retry
              </Button>
              <Button
                size="large"
                onClick={() => router.push("/")}
                className="h-12! rounded-2xl!"
              >
                Back
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-[linear-gradient(180deg,#f8fafc_0%,#eef2ff_55%,#f8fafc_100%)] px-4 py-10 sm:px-6">
        <div className="w-full max-w-xl rounded-[32px] bg-white px-6 py-10 text-center shadow-[0_24px_80px_rgba(15,23,42,0.08)]">
          <div className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">
            Session Chat
          </div>
          <div className="mt-3 text-2xl font-semibold text-slate-900">
            Loading session…
          </div>
          <div className="mt-2 text-sm text-slate-500">
            Fetching history and your participant identity for this session.
          </div>
        </div>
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
          isEndingSession={state.isEndingSession}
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
            <ConnectionBanner isConnected={state.isConnected} />
            <MessageList
              messages={messages}
              currentParticipantId={currentParticipantId}
              scrollRef={scrollRef}
            />
            <Composer
              value={state.draftMessage}
              onChange={handleDraftChange}
              onSend={handleSendMessage}
              isConnected={state.isConnected}
              isSending={state.isSending}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
