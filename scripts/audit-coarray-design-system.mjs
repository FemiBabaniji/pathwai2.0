import { readFileSync } from "node:fs";

const htmlPath = "public/coarray-landing-preview.html";
const landingRoutePath = "src/app/landing/page.tsx";
const cssPath = "public/coarray-design-system.css";

const html = readFileSync(htmlPath, "utf8");
const landingRoute = readFileSync(landingRoutePath, "utf8");
const css = readFileSync(cssPath, "utf8");

const failures = [];

const report = (condition, message) => {
  if (!condition) failures.push(message);
};

report(html.includes("./coarray-design-system.css"), "Landing preview must link coarray-design-system.css.");
report(!/<style\b/i.test(html), "Landing preview must not contain inline <style> tags.");
report(!/\sstyle=/i.test(html), "Landing preview must not contain inline style attributes.");

report(
  landingRoute.includes('href="/coarray-design-system.css"'),
  "Next /landing route must link coarray-design-system.css.",
);
report(!/<style\b/i.test(landingRoute), "Next /landing route must not contain inline <style> tags.");
report(!/\sstyle=/i.test(landingRoute), "Next /landing route must not contain inline style attributes.");
report(
  !/className=\{/.test(landingRoute),
  "Next /landing route must use static design-system class contracts, not computed classes.",
);

const resetLayerIndex = css.indexOf("@layer reset {");
report(resetLayerIndex > -1, "Design system must include a reset layer after tokens.");

if (resetLayerIndex > -1) {
  const nonTokenCss = css.slice(resetLayerIndex);
  const rawColorMatches = [...nonTokenCss.matchAll(/#[0-9a-fA-F]{3,8}|rgba?\(/g)];
  report(rawColorMatches.length === 0, `Raw colors outside token layer: ${rawColorMatches.length}.`);
}

const layoutPropertyPattern =
  /margin|padding|gap|height|width|radius|top|bottom|left|right|inset|line-height|blur|shadow|space|content|copy|line|min|max|outline-offset/;
const ignoredLayoutPropertyPattern =
  /font-size|letter-spacing|border(?:-|:)|radial-gradient|linear-gradient|repeating-linear-gradient|transparent|@media|transition|outline:/;

const offGridLengths = [];
for (const declaration of css.split(";")) {
  const separator = declaration.lastIndexOf(":");
  if (separator < 0) continue;

  const property = declaration.slice(0, separator).trim().split(/\n/).pop().trim();
  const value = declaration.slice(separator + 1).trim();

  if (!layoutPropertyPattern.test(property) || ignoredLayoutPropertyPattern.test(property)) continue;

  for (const match of value.matchAll(/-?\d*\.?\d+px/g)) {
    const number = Number(match[0].replace("px", ""));
    const isHairline = Math.abs(number) === 1;
    const isOnBaseline = number === 0 || Math.abs(number) % 4 === 0;
    if (!isHairline && !isOnBaseline) {
      offGridLengths.push(`${property}: ${value}`);
    }
  }
}

report(offGridLengths.length === 0, `Off-grid layout lengths: ${offGridLengths.length}.`);

if (failures.length) {
  console.error("CoArray design system audit failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log("CoArray design system audit passed.");
