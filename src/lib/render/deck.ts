import type {
  ComputedDeck,
  ComputedRender,
  ComputedRenderBlock,
  ComputedRenderRoom,
  DeckQualityWarning,
  DeckSlide,
  DeckSlideKind,
  DeckSlideLayout,
} from "@/types/render";

const MAX_BULLETS = 5;
const MAX_EVIDENCE = 4;
const MAX_BULLET_CHARS = 160;

function toTitleCase(value: string) {
  return value
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function normalizeLine(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

function sentenceSplit(value: string) {
  return value
    .split(/(?<=[.!?])\s+/)
    .map(normalizeLine)
    .filter(Boolean);
}

function extractBullets(block: ComputedRenderBlock) {
  const lines = block.content
    .split(/\n+/)
    .map((line) => normalizeLine(line.replace(/^[-*•]\s*/, "")))
    .filter(Boolean);

  if (lines.length > 1) {
    return lines;
  }

  return sentenceSplit(block.content);
}

function pickSlideKind(roomKey: string, blockType?: string): DeckSlideKind {
  if (roomKey.includes("timeline") || roomKey.includes("milestone") || roomKey.includes("plan")) return "timeline";
  if (roomKey.includes("decision") || blockType === "decision") return "decision";
  if (roomKey.includes("risk") || roomKey.includes("problem")) return "problem";
  if (roomKey.includes("outcome") || blockType === "outcome") return "recommendation";
  if (blockType === "deliverable") return "evidence";
  return "insight";
}

function pickLayout(kind: DeckSlideKind, bulletCount: number, evidenceCount: number): DeckSlideLayout {
  if (kind === "cover") return "cover";
  if (kind === "timeline") return "timeline";
  if (evidenceCount >= 2) return "evidence_grid";
  if (bulletCount > 3) return "headline";
  return "two_column";
}

function buildCoverSlide(render: ComputedRender): DeckSlide {
  const roomLabels = render.rooms.map((room) => room.label).slice(0, 3);
  return {
    id: "cover",
    kind: "cover",
    layout: "cover",
    title: render.render.name,
    kicker: "Consulting deck",
    headline: roomLabels.length ? roomLabels.join(" / ") : "Executive briefing",
    summary: `Intent: ${toTitleCase(render.render.intent)}`,
    bullets: [],
    evidence: [],
    speakerNotes: [
      `Built from ${render.metadata.totalBlocks} artefact blocks.`,
      render.metadata.maskedFields > 0
        ? `${render.metadata.maskedFields} masked field(s) applied at render time.`
        : "No masks were applied in this build.",
    ],
    sourceBlockIds: [],
  };
}

function buildAgendaSlide(render: ComputedRender): DeckSlide | null {
  const includedRooms = render.rooms.filter((room) => room.blocks.length > 0);
  if (includedRooms.length === 0) return null;

  return {
    id: "agenda",
    kind: "agenda",
    layout: "headline",
    title: "Agenda",
    kicker: "Deck flow",
    summary: "This deck is organized around the highest-signal artefact rooms.",
    bullets: includedRooms.map((room) => room.label).slice(0, MAX_BULLETS),
    evidence: [],
    speakerNotes: includedRooms.map((room) => `${room.label}: ${room.blocks.length} selected block(s).`),
    sourceBlockIds: includedRooms.flatMap((room) => room.blocks.map((block) => block.id)),
  };
}

function buildRoomSlide(room: ComputedRenderRoom): DeckSlide | null {
  if (room.blocks.length === 0) return null;

  const primary = room.blocks[0];
  const supporting = room.blocks.slice(1);
  const bullets = extractBullets(primary).slice(0, MAX_BULLETS);
  const evidence = supporting
    .flatMap((block) => {
      const headline = normalizeLine(block.caption || block.content);
      return headline ? [headline] : [];
    })
    .slice(0, MAX_EVIDENCE);
  const kind = pickSlideKind(room.roomKey, primary.blockType);
  const title = primary.caption || room.label;
  const summary = bullets[0] || normalizeLine(primary.content).slice(0, MAX_BULLET_CHARS);

  return {
    id: room.roomId,
    kind,
    layout: pickLayout(kind, bullets.length, evidence.length),
    title: normalizeLine(title) || room.label,
    kicker: toTitleCase(room.roomKey),
    headline: summary,
    summary,
    bullets,
    evidence,
    speakerNotes: room.blocks.map((block) => normalizeLine(block.rawContent || block.content)).filter(Boolean),
    sourceRoomKey: room.roomKey,
    sourceBlockIds: room.blocks.map((block) => block.id),
  };
}

function buildAppendixSlides(render: ComputedRender): DeckSlide[] {
  const appendixRooms = render.rooms.filter((room) => room.blocks.length > 1).slice(0, 2);

  return appendixRooms.map((room) => ({
    id: `appendix-${room.roomId}`,
    kind: "appendix",
    layout: "evidence_grid",
    title: `${room.label} Appendix`,
    kicker: "Supporting detail",
    summary: "Additional source material kept available for review.",
    bullets: room.blocks.slice(0, MAX_BULLETS).map((block) => normalizeLine(block.caption || block.content).slice(0, MAX_BULLET_CHARS)),
    evidence: room.blocks.slice(MAX_BULLETS, MAX_BULLETS + MAX_EVIDENCE).map((block) => normalizeLine(block.caption || block.content).slice(0, MAX_BULLET_CHARS)),
    speakerNotes: room.blocks.map((block) => normalizeLine(block.rawContent || block.content)).filter(Boolean),
    sourceRoomKey: room.roomKey,
    sourceBlockIds: room.blocks.map((block) => block.id),
  }));
}

function computeWarnings(slides: DeckSlide[]): DeckQualityWarning[] {
  const warnings: DeckQualityWarning[] = [];

  slides.forEach((slide) => {
    if (!slide.title.trim()) {
      warnings.push({
        slideId: slide.id,
        code: "missing_title",
        message: "Slide is missing a title.",
      });
    }

    if (slide.bullets.length === 0 && slide.evidence.length === 0 && slide.kind !== "cover") {
      warnings.push({
        slideId: slide.id,
        code: "empty_slide",
        message: "Slide has no bullet or evidence content.",
      });
    }

    if (slide.bullets.length > MAX_BULLETS || slide.bullets.some((bullet) => bullet.length > MAX_BULLET_CHARS)) {
      warnings.push({
        slideId: slide.id,
        code: "bullet_overflow",
        message: "Slide exceeds bullet count or bullet length guidance.",
      });
    }

    if (slide.evidence.length > MAX_EVIDENCE) {
      warnings.push({
        slideId: slide.id,
        code: "evidence_overflow",
        message: "Slide exceeds supporting evidence guidance.",
      });
    }
  });

  return warnings;
}

export function buildPitchDeck(render: ComputedRender): ComputedDeck {
  const slides: DeckSlide[] = [buildCoverSlide(render)];
  const agenda = buildAgendaSlide(render);
  if (agenda) slides.push(agenda);

  render.rooms.forEach((room) => {
    const slide = buildRoomSlide(room);
    if (slide) slides.push(slide);
  });

  slides.push(...buildAppendixSlides(render));

  const warnings = computeWarnings(slides);
  const estimatedReadingMinutes = Math.max(
    1,
    Math.round(
      slides.reduce((sum, slide) => sum + slide.bullets.length + slide.evidence.length + slide.speakerNotes.length * 0.5, 0) / 8,
    ),
  );

  return {
    title: render.render.name,
    subtitle: render.rooms.map((room) => room.label).slice(0, 3).join(" / ") || "Executive briefing",
    intent: render.render.intent,
    slides,
    quality: {
      warnings,
      estimatedReadingMinutes,
    },
  };
}
