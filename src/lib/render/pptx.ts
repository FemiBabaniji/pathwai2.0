import PptxGenJS from "pptxgenjs";
import { buildPitchDeck } from "@/lib/render/deck";
import type { ComputedDeck, ComputedRender, DeckSlide } from "@/types/render";

const PALETTE = {
  ink: "171717",
  muted: "6B6A66",
  paper: "FFFDF8",
  border: "D7CFBF",
  accent: "8E5C2D",
  accentSoft: "EFE2D0",
  accentDeep: "5D3717",
};

function addFooter(slide: PptxGenJS.Slide, index: number, total: number) {
  slide.addText(`${index + 1} / ${total}`, {
    x: 11.9,
    y: 7.0,
    w: 1.0,
    h: 0.2,
    align: "right",
    fontFace: "Aptos Mono",
    fontSize: 9,
    color: PALETTE.muted,
    margin: 0,
  });
}

function addNotes(slide: PptxGenJS.Slide, notes: string[]) {
  if (notes.length === 0) return;
  slide.addNotes(notes.join("\n\n"));
}

function addFrame(slide: PptxGenJS.Slide) {
  slide.addShape("rect", {
    x: 0.2,
    y: 0.2,
    w: 12.93,
    h: 7.1,
    line: { color: PALETTE.border, pt: 1 },
    fill: { color: PALETTE.paper },
  });
}

function renderCoverSlide(slide: PptxGenJS.Slide, deck: ComputedDeck) {
  slide.background = { color: "F5EFE3" };
  slide.addShape("rect", {
    x: 0,
    y: 0,
    w: 13.33,
    h: 7.5,
    line: { color: "F5EFE3", transparency: 100, pt: 0 },
    fill: { color: "F5EFE3" },
  });
  slide.addShape("rect", {
    x: 0.45,
    y: 0.45,
    w: 4.6,
    h: 6.6,
    line: { color: PALETTE.accent, pt: 0 },
    fill: { color: PALETTE.accentSoft },
  });
  slide.addText("Consulting deck", {
    x: 0.75,
    y: 0.8,
    w: 2.6,
    h: 0.3,
    fontFace: "Aptos Mono",
    fontSize: 12,
    color: PALETTE.accent,
    charSpacing: 3,
    bold: true,
    margin: 0,
  });
  slide.addText(deck.title, {
    x: 5.2,
    y: 1.2,
    w: 6.8,
    h: 1.8,
    fontFace: "Aptos Display",
    fontSize: 28,
    bold: true,
    color: PALETTE.ink,
    margin: 0,
    breakLine: false,
    fit: "shrink",
    valign: "middle",
  });
  slide.addText(deck.subtitle || "Executive briefing", {
    x: 5.25,
    y: 3.25,
    w: 5.5,
    h: 0.6,
    fontFace: "Aptos",
    fontSize: 16,
    color: PALETTE.muted,
    margin: 0,
  });
  slide.addText(`Estimated read time ${deck.quality.estimatedReadingMinutes} min`, {
    x: 5.25,
    y: 4.15,
    w: 3.2,
    h: 0.4,
    fontFace: "Aptos Mono",
    fontSize: 10,
    color: PALETTE.muted,
    margin: 0,
  });
}

function renderAgendaSlide(slide: PptxGenJS.Slide, slideData: DeckSlide) {
  addFrame(slide);
  slide.addText(slideData.title, {
    x: 0.7,
    y: 0.8,
    w: 4.2,
    h: 0.6,
    fontFace: "Aptos Display",
    fontSize: 24,
    bold: true,
    color: PALETTE.ink,
    margin: 0,
  });
  slideData.bullets.slice(0, 5).forEach((bullet, index) => {
    slide.addText(`${index + 1}. ${bullet}`, {
      x: 0.95,
      y: 1.7 + index * 0.72,
      w: 5.2,
      h: 0.4,
      fontFace: "Aptos",
      fontSize: 18,
      color: PALETTE.ink,
      margin: 0,
    });
  });
  slide.addShape("line", {
    x: 6.6,
    y: 1.4,
    w: 0,
    h: 4.8,
    line: { color: PALETTE.border, pt: 1.25 },
  });
  slide.addText(slideData.summary || "Deck flow", {
    x: 7,
    y: 1.8,
    w: 4.9,
    h: 1.2,
    fontFace: "Aptos",
    fontSize: 20,
    color: PALETTE.muted,
    italic: true,
    margin: 0,
  });
}

function renderContentSlide(slide: PptxGenJS.Slide, slideData: DeckSlide) {
  addFrame(slide);
  if (slideData.kicker) {
    slide.addText(slideData.kicker.toUpperCase(), {
      x: 0.7,
      y: 0.62,
      w: 3,
      h: 0.2,
      fontFace: "Aptos Mono",
      fontSize: 10,
      color: PALETTE.accent,
      bold: true,
      charSpacing: 2,
      margin: 0,
    });
  }
  slide.addText(slideData.title, {
    x: 0.7,
    y: 0.95,
    w: 5.1,
    h: 0.8,
    fontFace: "Aptos Display",
    fontSize: 24,
    bold: true,
    color: PALETTE.ink,
    margin: 0,
    fit: "shrink",
  });
  if (slideData.headline) {
    slide.addText(slideData.headline, {
      x: 0.7,
      y: 1.8,
      w: 6.0,
      h: 0.8,
      fontFace: "Aptos",
      fontSize: 18,
      color: PALETTE.muted,
      italic: true,
      margin: 0,
      fit: "shrink",
    });
  }

  slide.addShape("rect", {
    x: 0.7,
    y: 2.8,
    w: 5.6,
    h: 3.4,
    line: { color: PALETTE.border, pt: 1 },
    fill: { color: "FFFFFF" },
  });
  slide.addText("Key points", {
    x: 0.95,
    y: 3.0,
    w: 1.8,
    h: 0.2,
    fontFace: "Aptos Mono",
    fontSize: 10,
    color: PALETTE.muted,
    charSpacing: 1,
    margin: 0,
  });
  slide.addText(
    slideData.bullets.map((bullet) => ({ text: bullet, options: { bullet: { indent: 14 } } })),
    {
      x: 0.95,
      y: 3.35,
      w: 4.95,
      h: 2.5,
      fontFace: "Aptos",
      fontSize: 17,
      color: PALETTE.ink,
      breakLine: true,
      paraSpaceAfter: 10,
      valign: "top",
      fit: "shrink",
      margin: 0,
    },
  );

  slide.addShape("rect", {
    x: 6.75,
    y: 2.2,
    w: 5.1,
    h: 4.0,
    line: { color: PALETTE.border, pt: 1 },
    fill: { color: PALETTE.accentSoft },
  });
  slide.addText("Supporting evidence", {
    x: 7.0,
    y: 2.45,
    w: 2.7,
    h: 0.2,
    fontFace: "Aptos Mono",
    fontSize: 10,
    color: PALETTE.accentDeep,
    charSpacing: 1,
    margin: 0,
  });
  slide.addText(
    (slideData.evidence.length ? slideData.evidence : ["No additional evidence selected for this slide."]).join("\n\n"),
    {
      x: 7.0,
      y: 2.85,
      w: 4.45,
      h: 2.7,
      fontFace: "Aptos",
      fontSize: 16,
      color: PALETTE.ink,
      breakLine: true,
      fit: "shrink",
      margin: 0,
    },
  );
}

function renderSlide(slide: PptxGenJS.Slide, deck: ComputedDeck, slideData: DeckSlide, index: number) {
  if (slideData.kind === "cover") {
    renderCoverSlide(slide, deck);
  } else if (slideData.kind === "agenda") {
    renderAgendaSlide(slide, slideData);
  } else {
    renderContentSlide(slide, slideData);
  }

  addFooter(slide, index, deck.slides.length);
  addNotes(slide, slideData.speakerNotes);
}

export function createPitchDeckPresentation(render: ComputedRender) {
  const deck = render.deck ?? buildPitchDeck(render);
  const pptx = new PptxGenJS();

  pptx.layout = "LAYOUT_WIDE";
  pptx.author = "Codex";
  pptx.company = "CoArray";
  pptx.subject = `Pitch deck render for ${render.render.name}`;
  pptx.title = deck.title;
  pptx.theme = {
    headFontFace: "Aptos Display",
    bodyFontFace: "Aptos",
  };

  deck.slides.forEach((slideData, index) => {
    const slide = pptx.addSlide();
    renderSlide(slide, deck, slideData, index);
  });

  return { pptx, deck };
}

export async function exportPitchDeckPptx(render: ComputedRender) {
  const { pptx, deck } = createPitchDeckPresentation(render);
  const buffer = await pptx.write({ outputType: "nodebuffer", compression: true });
  return {
    buffer: Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer as ArrayBuffer),
    deck,
  };
}
