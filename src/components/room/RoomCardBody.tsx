"use client";

import { motion } from "framer-motion";
import { useC } from "@/hooks/useC";
import { BlockComposer } from "./BlockComposer";
import type { ArtefactRole } from "@/types/member";
import type { Block, RoomV2 } from "@/types/room";

type RoomCardColors = ReturnType<typeof useC>;

type RoomCardExpandedBodyProps = {
  colors: RoomCardColors;
  feedbackText: string;
  onBlocksChange: (blocks: Block[]) => void;
  onFeedback: (decision: "feedback" | "complete") => void;
  onFeedbackTextChange: (value: string) => void;
  onSubmit: () => void;
  role: ArtefactRole;
  room: RoomV2;
};

function MemberPanel({ colors, onBlocksChange, onSubmit, room }: Pick<RoomCardExpandedBodyProps, "colors" | "onBlocksChange" | "onSubmit" | "room">) {
  return (
    <>
      <BlockComposer blocks={room.blocks || []} purpose={room.purpose} onChange={onBlocksChange} onSubmit={room.pace !== "ongoing" ? onSubmit : undefined} readOnly={room.status === "submitted"} />
      {room.feedback ? (
        <div style={{ marginTop: 12, padding: 10, background: room.status === "feedback" ? colors.amber + "10" : colors.green + "10", borderLeft: `2px solid ${room.status === "feedback" ? colors.amber : colors.green}`, borderRadius: 4 }}>
          <div style={{ fontSize: 10, color: room.status === "feedback" ? colors.amber : colors.green, marginBottom: 4, fontWeight: 500 }}>
            {room.status === "feedback" ? "Needs revision" : "Approved"}
          </div>
          <div style={{ fontSize: 12, color: colors.t2, lineHeight: 1.5, fontStyle: "italic" }}>{room.feedback}</div>
        </div>
      ) : null}
    </>
  );
}

function MentorFeedbackPanel({ colors, feedbackText, onFeedback, onFeedbackTextChange }: Pick<RoomCardExpandedBodyProps, "colors" | "feedbackText" | "onFeedback" | "onFeedbackTextChange">) {
  return (
    <div style={{ marginTop: 16, paddingTop: 12, borderTop: `1px solid ${colors.sep}` }}>
      <textarea value={feedbackText} onChange={(event) => onFeedbackTextChange(event.target.value)} placeholder="Write feedback..." style={{ width: "100%", padding: 10, fontSize: 12, color: colors.t1, background: colors.edge + "30", border: "none", borderRadius: 4, outline: "none", resize: "vertical", minHeight: 60, lineHeight: 1.5 }} />
      <div style={{ display: "flex", gap: 8, marginTop: 8, justifyContent: "flex-end" }}>
        <button onClick={() => onFeedback("feedback")} style={{ padding: "6px 12px", fontSize: 11, color: colors.amber, background: colors.amber + "15", border: "none", borderRadius: 4, cursor: "pointer" }}>
          Needs revision
        </button>
        <button onClick={() => onFeedback("complete")} style={{ padding: "6px 12px", fontSize: 11, color: colors.green, background: colors.green + "15", border: "none", borderRadius: 4, cursor: "pointer" }}>
          Approve
        </button>
      </div>
    </div>
  );
}

function MentorPanel(props: Pick<RoomCardExpandedBodyProps, "colors" | "feedbackText" | "onFeedback" | "onFeedbackTextChange" | "room">) {
  const { colors, feedbackText, onFeedback, onFeedbackTextChange, room } = props;

  return (
    <>
      <BlockComposer blocks={room.blocks || []} purpose={room.purpose} onChange={() => {}} readOnly />
      {room.status === "submitted" ? <MentorFeedbackPanel colors={colors} feedbackText={feedbackText} onFeedback={onFeedback} onFeedbackTextChange={onFeedbackTextChange} /> : null}
    </>
  );
}

function AdminPanel({ colors, room }: Pick<RoomCardExpandedBodyProps, "colors" | "room">) {
  return (
    <div>
      <p style={{ fontSize: 12, color: colors.t3, margin: 0 }}>{room.purpose}</p>
      {room.blocks && room.blocks.length > 0 ? <div style={{ marginTop: 10, fontSize: 11, color: colors.t4 }}>{room.blocks.length} block{room.blocks.length !== 1 ? "s" : ""} added</div> : null}
    </div>
  );
}

export function RoomCardExpandedBody({ colors, feedbackText, onBlocksChange, onFeedback, onFeedbackTextChange, onSubmit, role, room }: RoomCardExpandedBodyProps) {
  return (
    <motion.div
      key="expanded"
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.2 }}
      style={{ flex: 1, overflow: "auto", padding: "0 14px 14px", minHeight: 0 }}
      onClick={(event) => event.stopPropagation()}
    >
      {role === "member" ? <MemberPanel colors={colors} onBlocksChange={onBlocksChange} onSubmit={onSubmit} room={room} /> : null}
      {role === "mentor" ? <MentorPanel colors={colors} feedbackText={feedbackText} onFeedback={onFeedback} onFeedbackTextChange={onFeedbackTextChange} room={room} /> : null}
      {role === "admin" ? <AdminPanel colors={colors} room={room} /> : null}
    </motion.div>
  );
}

export function RoomCardCollapsedBody({ colors, room }: { colors: RoomCardColors; room: RoomV2 }) {
  return (
    <motion.div
      key="collapsed"
      initial={{ opacity: 0 }}
      animate={{ opacity: 0.6 }}
      exit={{ opacity: 0 }}
      style={{ padding: "0 14px 10px", fontSize: 11, color: colors.t4, lineHeight: 1.4, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
    >
      {room.blocks && room.blocks.length > 0 ? `${room.blocks.length} block${room.blocks.length !== 1 ? "s" : ""}` : room.purpose?.slice(0, 50) || "..."}
    </motion.div>
  );
}
