"use client";

import { useState } from "react";

export function usePrototype(_slug: string) {
  const [config, setConfig] = useState<unknown>(null);
  const [currentScreen, setCurrentScreen] = useState(0);

  // TODO: Fetch prototype config from /api/p/{slug}/prototype

  return { config, currentScreen, setConfig, setCurrentScreen };
}
