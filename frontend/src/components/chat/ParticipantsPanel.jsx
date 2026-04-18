"use client";

import { Avatar, Card, Typography } from "antd";

const { Text, Title } = Typography;

const getInitials = (name) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

export default function ParticipantsPanel({
  participants,
  currentParticipantId,
  hostId,
}) {
  return (
    <Card className="h-full rounded-[28px] border-0 shadow-[0_18px_60px_rgba(15,23,42,0.06)]">
      <div className="flex h-full min-h-0 flex-col gap-5">
        <div className="flex flex-col gap-1">
          <Text className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
            People
          </Text>
          <Title level={4} className="!m-0 !text-slate-900">
            Session members
          </Title>
        </div>

        <div className="flex min-h-0 flex-col gap-3 overflow-y-auto pr-1">
          {participants.map((participant) => (
            <div
              key={participant.id}
              className="flex items-center gap-3 rounded-2xl bg-slate-50/70 px-3 py-3 ring-1 ring-slate-200/60"
            >
              <Avatar className="!bg-slate-900 !text-sm !font-semibold">
                {getInitials(participant.name)}
              </Avatar>
              <div className="flex flex-1 flex-col gap-1">
                <Text className="text-sm font-semibold text-slate-900">
                  {participant.name}
                  {participant.id === currentParticipantId ? " (You)" : ""}
                </Text>
                <div className="flex flex-wrap items-center gap-2">
                  <Text className="text-xs text-slate-500">
                    {participant.isOnline ? "Online now" : "Offline"}
                  </Text>
                  {participant.id === hostId ? (
                    <Text
                      className="rounded-full bg-slate-900 px-2 py-0.5 text-[11px] font-semibold text-white"
                      style={{ color: "#fff" }}
                    >
                      Host
                    </Text>
                  ) : null}
                </div>
              </div>
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  participant.isOnline ? "bg-emerald-500" : "bg-slate-300"
                }`}
              />
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}
