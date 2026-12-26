// Sizing and timing rules for the feature films (components/Film.tsx), kept free of the DOM so they can be tested.

// Below this width a film drops the sidebar and title bar and lays its window out like the app on a phone.
export const WIDE = 720;

// The mock UI is laid out at the width it is shown at, in 40px steps, and only ever scaled up to fill the
// remainder. Its text therefore keeps its real size instead of shrinking with the frame. Under 280px (phones
// narrower than any we support) it scales down rather than breaking.
export const canvasWidth = (px: number): number => Math.min(960, Math.max(280, Math.floor(px / 40) * 40));

export interface Marks { labels: Record<string, number>; duration: number }

// Chapter i runs from label c{i} to the next chapter's label, or to the end of the film.
export const chapterSpan = ({ labels, duration }: Marks, i: number, count: number): [number, number] => [
  labels[`c${i}`] ?? 0,
  i + 1 < count ? labels[`c${i + 1}`] : duration,
];

// The moment that tells chapter i's story as a still: label s{i} where the film sets one, otherwise the
// chapter's last frame (a hair early, so the next chapter's opening state does not show).
export const stillAt = (marks: Marks, i: number, count: number): number => marks.labels[`s${i}`] ?? chapterSpan(marks, i, count)[1] - 0.01;
