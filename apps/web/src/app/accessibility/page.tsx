import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Accessibility statement",
  description:
    "Accessibility standards, keyboard navigation, contrast, responsive mobile design, and reduced motion support.",
};

export default function AccessibilityPage() {
  return (
    <article className="card stack-md">
      <h1>Accessibility statement</h1>
      <p>
        <strong>heart-risk</strong> aims to conform with{" "}
        <strong>WCAG 2.2 Level AA</strong> across light and dark themes on both
        small mobile viewports (360 px wide) and desktop screens.
      </p>

      <h2>Built-in accessibility practices</h2>
      <ul>
        <li>
          <strong>Keyboard support:</strong> includes a skip-to-content link,
          semantic headings and landmarks, and visible focus outlines on every
          interactive element.
        </li>
        <li>
          <strong>Touch targets &amp; forms:</strong> interactive controls
          maintain at least 44 px minimum target sizing, inline plain-language
          help (no hover-only tooltips), numeric virtual keyboards via{" "}
          <code>inputmode</code>, and programmatic error associations.
        </li>
        <li>
          <strong>Calm colour &amp; themes:</strong> light and dark themes meet
          AA contrast ratios. Red is reserved strictly for the emergency notice
          so numeric estimates never appear alarming.
        </li>
        <li>
          <strong>Motion &amp; numeracy:</strong> honours{" "}
          <code>prefers-reduced-motion</code> and uses tabular numerals
          alongside a 100-person visual icon array with text equivalents.
        </li>
      </ul>

      <h2>Verification status</h2>
      <p>
        Automated axe-core accessibility checks, keyboard-only end-to-end flows,
        and manual screen reader verification (VoiceOver and NVDA) are scheduled
        for Phase 3 hardening.
      </p>
    </article>
  );
}
