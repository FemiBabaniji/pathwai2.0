import type { Variants } from "framer-motion";

export const HEIGHT_SPRING = {
  type: "spring",
  stiffness: 280,
  damping: 26,
  mass: 1.0,
} as const;

export const DOCK_SPRING = {
  type: "spring",
  stiffness: 540,
  damping: 40,
  mass: 1,
} as const;

export const SLIDE_SPRING = {
  type: "spring",
  stiffness: 380,
  damping: 34,
  mass: 0.95,
} as const;

export const tabVariants: Variants = {
  enter: (direction: number) => ({
    x: direction >= 0 ? "22%" : "-22%",
    opacity: 0,
  }),
  center: {
    x: "0%",
    opacity: 1,
    transition: SLIDE_SPRING,
  },
  exit: (direction: number) => ({
    x: direction >= 0 ? "-22%" : "22%",
    opacity: 0,
    transition: SLIDE_SPRING,
  }),
};
