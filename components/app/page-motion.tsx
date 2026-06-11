"use client";

import type { ReactNode } from "react";

import { MotionInView } from "@/components/motion/primitives";

export function PageMotion({ children }: { children: ReactNode }) {
  return (
    <MotionInView className="space-y-0" variant="fadeUp">
      {children}
    </MotionInView>
  );
}
