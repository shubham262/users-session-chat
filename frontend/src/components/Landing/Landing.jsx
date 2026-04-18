"use client";

import { message } from "antd";
import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import EmptyStateCard from "@/components/chat/EmptyStateCard";
import { createSession, joinSession } from "@/helpers/api";
import { getOrCreateUserId } from "@/helpers/userId";

export default function Landing() {
  const router = useRouter();

  const [form, setForm] = useState(() => ({
    mode: "create",
    name: "",
    sessionId: "",
  }));
  const [isSubmitting, setIsSubmitting] = useState(false);

  const canSubmit = useMemo(() => {
    if (!form.name.trim()) {
      return false;
    }
    if (form.mode === "join" && !form.sessionId.trim()) {
      return false;
    }
    return true;
  }, [form.mode, form.name, form.sessionId]);

  const handleChange = useCallback((key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  }, []);

  const handleCreate = useCallback(async () => {
    if (!canSubmit) {
      return message.error("Please enter your name.");
    }

    setIsSubmitting(true);

    try {
      const userId = getOrCreateUserId();
      const payload = await createSession({ name: form.name, userId });
      message.success(
        "Session created. Share the invite link to bring others in.",
      );
      router.push(`/session/${payload.session.id}`);
    } catch (error) {
      message.error(error.message);
    } finally {
      setIsSubmitting(false);
    }
  }, [canSubmit, form.name, message, router]);

  const handleJoin = useCallback(async () => {
    if (!canSubmit) {
      return message.error("Please enter your name and a session ID.");
    }

    setIsSubmitting(true);

    try {
      const userId = getOrCreateUserId();
      const payload = await joinSession({
        name: form.name,
        sessionId: form.sessionId,
        userId,
      });
      message.success("You joined the session.");
      router.push(`/session/${payload.session.id}`);
    } catch (error) {
      message.error(error.message);
    } finally {
      setIsSubmitting(false);
    }
  }, [canSubmit, form.name, form.sessionId, message, router]);

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[linear-gradient(180deg,#f8fafc_0%,#eef2ff_55%,#f8fafc_100%)] px-4 py-10 sm:px-6">
      <EmptyStateCard
        mode={form.mode}
        formValues={form}
        onChange={handleChange}
        onCreate={handleCreate}
        onJoin={handleJoin}
        isSubmitting={isSubmitting}
      />
    </div>
  );
}
