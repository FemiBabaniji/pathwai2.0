"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useC } from "@/hooks/useC";
import { Lbl } from "@/components/primitives/Lbl";
import { Dot } from "@/components/primitives/Dot";
import type { RoomV2, Block, Pace, RoomStatusV2 } from "@/types/room";
import type { ArtefactRole } from "@/types/member";
import { RoomCardCollapsedBody, RoomCardExpandedBody } from "./RoomCardBody";

const SP = { type: "spring", stiffness: 300, damping: 30 } as const;

type RoomCardProps = {
  room: RoomV2;
  role: ArtefactRole;
  onUpdate: (updates: Partial<RoomV2>) => void;
  isActive?: boolean;
  onActivate?: () => void;
};

export function RoomCard({
  room,
  role,
  onUpdate,
  isActive = false,
  onActivate,
}: RoomCardProps) {
  const C = useC();
  const [feedbackText, setFeedbackText] = useState("");

  const paceColors: Record<Pace, string> = {
    foundation: C.green,
    development: C.blue,
    ongoing: C.t3,
  };

  const handleBlocksChange = (blocks: Block[]) => {
    onUpdate({
      blocks,
      status: blocks.length > 0 ? "active" : "empty",
    });
  };

  const handleSubmit = () => {
    if (room.pace === "ongoing") return; // Ongoing rooms don't submit
    onUpdate({ status: "submitted" });
  };

  const handleFeedback = (decision: "feedback" | "complete") => {
    onUpdate({
      status: decision,
      feedback: feedbackText,
      feedbackAt: new Date().toISOString(),
    });
    setFeedbackText("");
  };

  return (
    <motion.div
      layout
      transition={SP}
      onClick={onActivate}
      style={{
        flex: isActive ? 3 : 1,
        minHeight: 0,
        display: "flex",
        flexDirection: "column",
        borderBottom: `1px solid ${C.sep}`,
        cursor: onActivate ? "pointer" : "default",
        overflow: "hidden",
      }}
    >
      {/* Header - always visible */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "10px 14px",
          flexShrink: 0,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Lbl style={{ fontSize: 10 }}>{room.label}</Lbl>
          <span
            className="mono"
            style={{
              fontSize: 8,
              padding: "2px 5px",
              borderRadius: 3,
              background: paceColors[room.pace] + "20",
              color: paceColors[room.pace],
              textTransform: "uppercase",
            }}
          >
            {room.pace}
          </span>
        </div>
        <Dot status={room.status as RoomStatusV2} />
      </div>

      {/* Expanded content */}
      <AnimatePresence mode="wait">
        {isActive ? (
          <RoomCardExpandedBody
            colors={C}
            feedbackText={feedbackText}
            onBlocksChange={handleBlocksChange}
            onFeedback={handleFeedback}
            onFeedbackTextChange={setFeedbackText}
            onSubmit={handleSubmit}
            role={role}
            room={room}
          />
        ) : (
          <RoomCardCollapsedBody colors={C} room={room} />
        )}
      </AnimatePresence>
    </motion.div>
  );
}
