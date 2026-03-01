"use client";

import { useMemo, useState, useCallback, useRef, useEffect } from "react";
import { motion } from "motion/react";
import {
  Smartphone,
  Monitor,
  Shield,
  Maximize2,
  ZoomIn,
  ZoomOut,
  ChevronRight,
  Network,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import type { Module, Feature } from "@/hooks/useLiveProposal";

// ─── Constants ─────────────────────────────────────────

const PADDING = 40;
const ROOT_W = 190;
const ROOT_H = 120;
const SYSTEM_W = 155;
const SYSTEM_H = 40;
const MODULE_W = 145;
const MODULE_H = 32;
const FEATURE_W = 175;
const FEATURE_H = 26;
const LEVEL_GAP = 50;
const NODE_GAP = 6;

const SYSTEM_COLORS = [
  "#10B981",
  "#3B82F6",
  "#8B5CF6",
  "#F59E0B",
  "#EF4444",
  "#06B6D4",
  "#EC4899",
];

const PRIORITY_DOT: Record<string, string> = {
  must: "#10B981",
  should: "#F59E0B",
  could: "#94A3B8",
  wont: "#EF4444",
};

const APP_ICON: Record<string, typeof Smartphone> = {
  mobile: Smartphone,
  web: Monitor,
  admin: Shield,
};

// ─── Types ─────────────────────────────────────────────

interface TreeNode {
  id: string;
  label: string;
  type: "root" | "system" | "module" | "feature";
  color: string;
  children: TreeNode[];
  meta: Record<string, unknown>;
}

interface Laid {
  id: string;
  label: string;
  type: TreeNode["type"];
  color: string;
  meta: Record<string, unknown>;
  x: number;
  y: number;
  w: number;
  h: number;
  children: Laid[];
}

interface Edge {
  key: string;
  from: { x: number; y: number };
  to: { x: number; y: number };
  color: string;
}

// ─── Props ─────────────────────────────────────────────

interface ScopeMindmapProps {
  featureTree: Module[];
  projectName: string;
  totalCost: number;
  onFeatureClick?: (featureId: string) => void;
}

// ─── Helpers ───────────────────────────────────────────

function fHours(f: Feature): number {
  return f.hours_frontend + f.hours_backend + (f.hours_integration ?? 0);
}

function fCost(f: Feature): number {
  return fHours(f) * 20;
}

function dims(type: TreeNode["type"]) {
  switch (type) {
    case "root":
      return { w: ROOT_W, h: ROOT_H };
    case "system":
      return { w: SYSTEM_W, h: SYSTEM_H };
    case "module":
      return { w: MODULE_W, h: MODULE_H };
    case "feature":
      return { w: FEATURE_W, h: FEATURE_H };
  }
}

// ─── Build Tree ────────────────────────────────────────

function buildTree(
  modules: Module[],
  projectName: string,
  totalCost: number,
): TreeNode {
  const groups = new Map<
    string,
    { name: string; type: string; mods: Module[] }
  >();
  for (const mod of modules) {
    const id = mod.app_id || "main";
    const g = groups.get(id);
    if (g) {
      g.mods.push(mod);
    } else {
      groups.set(id, {
        name: mod.app_name || "Main App",
        type: mod.app_type || "mobile",
        mods: [mod],
      });
    }
  }

  let ci = 0;
  const systems: TreeNode[] = [];

  for (const [appId, group] of groups) {
    const color = SYSTEM_COLORS[ci % SYSTEM_COLORS.length];
    ci++;

    const modNodes: TreeNode[] = group.mods.map((mod) => {
      const feats: TreeNode[] = mod.features.map((f) => ({
        id: f.feature_id,
        label: f.name,
        type: "feature" as const,
        color,
        children: [],
        meta: {
          priority: f.priority,
          enabled: f.enabled,
          locked: f.locked,
          hours: fHours(f),
          cost: fCost(f),
        },
      }));

      const enabled = mod.features.filter((f) => f.enabled);
      return {
        id: mod.module_id,
        label: mod.module_name,
        type: "module" as const,
        color,
        children: feats,
        meta: {
          total: mod.features.length,
          enabled: enabled.length,
          hours: enabled.reduce((s, f) => s + fHours(f), 0),
          cost: enabled.reduce((s, f) => s + fCost(f), 0),
        },
      };
    });

    const allFeats = group.mods.flatMap((m) => m.features);
    const enabledFeats = allFeats.filter((f) => f.enabled);
    systems.push({
      id: appId,
      label: group.name,
      type: "system",
      color,
      children: modNodes,
      meta: {
        appType: group.type,
        modules: group.mods.length,
        features: allFeats.length,
        enabledFeatures: enabledFeats.length,
        cost: enabledFeats.reduce((s, f) => s + fCost(f), 0),
      },
    });
  }

  return {
    id: "root",
    label: projectName,
    type: "root",
    color: "#1E293B",
    children: systems,
    meta: {
      systems: systems.length,
      features: systems.reduce(
        (s, sys) => s + (sys.meta.features as number),
        0,
      ),
      cost: totalCost,
    },
  };
}

// ─── Layout ────────────────────────────────────────────

function subH(node: TreeNode, exp: Set<string>): number {
  const d = dims(node.type);
  if (!node.children.length || !exp.has(node.id)) return d.h;
  const ch =
    node.children.reduce((s, c) => s + subH(c, exp), 0) +
    (node.children.length - 1) * NODE_GAP;
  return Math.max(d.h, ch);
}

function layoutNode(
  node: TreeNode,
  x: number,
  yc: number,
  exp: Set<string>,
): Laid {
  const d = dims(node.type);
  const result: Laid = {
    id: node.id,
    label: node.label,
    type: node.type,
    color: node.color,
    meta: node.meta,
    x,
    y: yc - d.h / 2,
    w: d.w,
    h: d.h,
    children: [],
  };

  if (node.children.length && exp.has(node.id)) {
    const cx = x + d.w + LEVEL_GAP;
    const totalCH =
      node.children.reduce((s, c) => s + subH(c, exp), 0) +
      (node.children.length - 1) * NODE_GAP;
    let cy = yc - totalCH / 2;
    result.children = node.children.map((child) => {
      const childH = subH(child, exp);
      const childCenter = cy + childH / 2;
      const laid = layoutNode(child, cx, childCenter, exp);
      cy += childH + NODE_GAP;
      return laid;
    });
  }

  return result;
}

function flatNodes(node: Laid): Laid[] {
  return [node, ...node.children.flatMap(flatNodes)];
}

function collectEdges(node: Laid): Edge[] {
  const result: Edge[] = [];
  for (const child of node.children) {
    result.push({
      key: `${node.id}->${child.id}`,
      from: { x: node.x + node.w, y: node.y + node.h / 2 },
      to: { x: child.x, y: child.y + child.h / 2 },
      color: child.color,
    });
    result.push(...collectEdges(child));
  }
  return result;
}

function bezier(
  f: { x: number; y: number },
  t: { x: number; y: number },
): string {
  const mx = (f.x + t.x) / 2;
  return `M ${f.x} ${f.y} C ${mx} ${f.y}, ${mx} ${t.y}, ${t.x} ${t.y}`;
}

// ─── Node Renderer ─────────────────────────────────────

function NodeView({
  node,
  expanded,
  onToggle,
  onFeatureClick,
  onHover,
}: {
  node: Laid;
  expanded: Set<string>;
  onToggle: (id: string) => void;
  onFeatureClick?: (id: string) => void;
  onHover: (node: Laid | null) => void;
}) {
  const isExp = expanded.has(node.id);

  if (node.type === "root") {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        className="absolute rounded-xl shadow-lg flex flex-col items-center justify-center text-center p-3 cursor-pointer
          bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-600"
        style={{ left: node.x, top: node.y, width: node.w, height: node.h }}
        onDoubleClick={() => onToggle("__all__")}
        onMouseEnter={() => onHover(node)}
        onMouseLeave={() => onHover(null)}
      >
        <p className="text-sm font-bold text-gray-900 dark:text-white truncate w-full">
          {node.label}
        </p>
        <div className="mt-1.5 space-y-0.5">
          <p className="text-[10px] text-gray-500 dark:text-gray-400">
            {node.meta.systems as number} Systems &middot;{" "}
            {node.meta.features as number} Features
          </p>
          <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            ${(node.meta.cost as number).toLocaleString()}
          </p>
        </div>
      </motion.div>
    );
  }

  if (node.type === "system") {
    const Icon = APP_ICON[node.meta.appType as string] || Smartphone;
    return (
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        className="absolute rounded-full flex items-center gap-1.5 px-3 cursor-pointer shadow-sm border select-none"
        style={{
          left: node.x,
          top: node.y,
          width: node.w,
          height: node.h,
          backgroundColor: node.color + "18",
          borderColor: node.color + "40",
        }}
        onClick={() => onToggle(node.id)}
        onMouseEnter={() => onHover(node)}
        onMouseLeave={() => onHover(null)}
      >
        <Icon className="size-3.5 shrink-0" style={{ color: node.color }} />
        <span className="text-[11px] font-semibold truncate text-gray-800 dark:text-white">
          {node.label}
        </span>
        <span
          className="ml-auto text-[9px] font-mono shrink-0 rounded-full px-1.5 py-0.5 text-white"
          style={{ backgroundColor: node.color + "90" }}
        >
          {node.meta.features as number}
        </span>
        <ChevronRight
          className={`size-3 shrink-0 transition-transform duration-200 text-gray-500 dark:text-slate-400 ${isExp ? "rotate-90" : ""}`}
        />
      </motion.div>
    );
  }

  if (node.type === "module") {
    return (
      <motion.div
        initial={{ opacity: 0, x: -10 }}
        animate={{ opacity: 1, x: 0 }}
        className="absolute rounded-lg flex items-center gap-1.5 px-2.5 cursor-pointer border select-none
          bg-white dark:bg-slate-800/80 border-gray-200 dark:border-slate-700 hover:shadow-sm transition-shadow"
        style={{
          left: node.x,
          top: node.y,
          width: node.w,
          height: node.h,
          borderLeftWidth: 3,
          borderLeftColor: node.color,
        }}
        onClick={() => onToggle(node.id)}
        onMouseEnter={() => onHover(node)}
        onMouseLeave={() => onHover(null)}
      >
        <span className="text-[11px] truncate text-gray-700 dark:text-slate-200">
          {node.label}
        </span>
        <span className="ml-auto text-[9px] text-gray-400 dark:text-slate-500 shrink-0">
          {node.meta.enabled as number}/{node.meta.total as number}
        </span>
        <ChevronRight
          className={`size-3 shrink-0 transition-transform duration-200 text-gray-400 dark:text-slate-500 ${isExp ? "rotate-90" : ""}`}
        />
      </motion.div>
    );
  }

  // Feature leaf
  return (
    <motion.div
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      className={`absolute rounded flex items-center gap-1.5 px-2.5 cursor-pointer transition-all
        hover:ring-1 hover:ring-blue-400/30
        ${node.meta.enabled ? "" : "opacity-50"}`}
      style={{ left: node.x, top: node.y, width: node.w, height: node.h }}
      onClick={() => onFeatureClick?.(node.id)}
      onMouseEnter={() => onHover(node)}
      onMouseLeave={() => onHover(null)}
    >
      <div
        className="w-2 h-2 rounded-full shrink-0"
        style={{
          backgroundColor:
            PRIORITY_DOT[node.meta.priority as string] || PRIORITY_DOT.could,
        }}
      />
      <span
        className={`text-[11px] truncate ${
          node.meta.enabled
            ? "text-gray-700 dark:text-slate-300"
            : "text-gray-400 dark:text-slate-600 line-through"
        }`}
      >
        {node.label}
      </span>
    </motion.div>
  );
}

// ─── Tooltip ───────────────────────────────────────────

function MindmapTooltip({
  node,
}: {
  node: Laid;
}) {
  let line1 = node.label;
  let line2 = "";

  if (node.type === "feature") {
    line2 = `${node.meta.priority} · ${node.meta.hours}h · $${(node.meta.cost as number).toLocaleString()}`;
  } else if (node.type === "module") {
    line2 = `${node.meta.enabled} features · ${node.meta.hours}h · $${(node.meta.cost as number).toLocaleString()}`;
  } else if (node.type === "system") {
    line2 = `${node.meta.modules} modules · ${node.meta.features} features · $${(node.meta.cost as number).toLocaleString()}`;
  } else {
    line2 = `${node.meta.systems} systems · ${node.meta.features} features`;
  }

  return (
    <div
      className="absolute z-50 bg-gray-900 dark:bg-slate-800 text-white text-[11px] rounded-lg px-3 py-2 shadow-xl pointer-events-none border border-gray-700 dark:border-slate-600 whitespace-nowrap"
      style={{ left: node.x + node.w + 8, top: node.y - 4 }}
    >
      <p className="font-medium">{line1}</p>
      <p className="text-gray-400">{line2}</p>
    </div>
  );
}

// ─── Legend ────────────────────────────────────────────

function Legend() {
  return (
    <div className="flex items-center gap-3 text-[10px] flex-wrap">
      {Object.entries(PRIORITY_DOT).map(([key, color]) => (
        <div key={key} className="flex items-center gap-1">
          <div
            className="w-2 h-2 rounded-full"
            style={{ backgroundColor: color }}
          />
          <span className="text-gray-500 dark:text-slate-400 capitalize">
            {key}
          </span>
        </div>
      ))}
    </div>
  );
}

// ─── Mobile View ───────────────────────────────────────

function MobileTreeView({
  tree,
  onFeatureClick,
}: {
  tree: TreeNode;
  onFeatureClick?: (id: string) => void;
}) {
  const [mExp, setMExp] = useState<Set<string>>(() => {
    const s = new Set<string>();
    tree.children.forEach((sys) => s.add(sys.id));
    return s;
  });

  const toggle = (id: string) => {
    setMExp((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="p-4 space-y-2 max-h-[500px] overflow-y-auto">
      {tree.children.map((sys) => {
        const Icon = APP_ICON[sys.meta.appType as string] || Smartphone;
        const isExp = mExp.has(sys.id);
        return (
          <div key={sys.id}>
            <button
              className="w-full flex items-center gap-2 px-3 py-2 rounded-lg border text-left"
              style={{
                backgroundColor: sys.color + "10",
                borderColor: sys.color + "30",
              }}
              onClick={() => toggle(sys.id)}
            >
              <Icon
                className="size-4 shrink-0"
                style={{ color: sys.color }}
              />
              <span className="text-sm font-medium text-gray-800 dark:text-white truncate">
                {sys.label}
              </span>
              <span className="ml-auto text-xs text-gray-400 shrink-0">
                {sys.meta.features as number}
              </span>
              <ChevronRight
                className={`size-3 shrink-0 transition-transform ${isExp ? "rotate-90" : ""}`}
              />
            </button>
            {isExp && (
              <div className="ml-4 mt-1 space-y-1">
                {sys.children.map((mod) => {
                  const modExp = mExp.has(mod.id);
                  return (
                    <div key={mod.id}>
                      <button
                        className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded text-left border-l-2
                          hover:bg-gray-50 dark:hover:bg-slate-800"
                        style={{ borderLeftColor: sys.color }}
                        onClick={() => toggle(mod.id)}
                      >
                        <span className="text-xs text-gray-700 dark:text-slate-200 truncate">
                          {mod.label}
                        </span>
                        <span className="ml-auto text-[10px] text-gray-400 shrink-0">
                          {mod.meta.enabled as number}/
                          {mod.meta.total as number}
                        </span>
                        <ChevronRight
                          className={`size-3 shrink-0 transition-transform ${modExp ? "rotate-90" : ""}`}
                        />
                      </button>
                      {modExp && (
                        <div className="ml-4 mt-0.5 space-y-0.5">
                          {mod.children.map((feat) => (
                            <div
                              key={feat.id}
                              className={`flex items-center gap-1.5 px-2 py-1 rounded cursor-pointer
                                hover:bg-gray-50 dark:hover:bg-slate-800
                                ${feat.meta.enabled ? "" : "opacity-50"}`}
                              onClick={() => onFeatureClick?.(feat.id)}
                            >
                              <div
                                className="w-1.5 h-1.5 rounded-full shrink-0"
                                style={{
                                  backgroundColor:
                                    PRIORITY_DOT[
                                      feat.meta.priority as string
                                    ] || PRIORITY_DOT.could,
                                }}
                              />
                              <span
                                className={`text-[11px] truncate ${
                                  feat.meta.enabled
                                    ? "text-gray-700 dark:text-slate-300"
                                    : "text-gray-400 line-through"
                                }`}
                              >
                                {feat.label}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Main Component ────────────────────────────────────

export function ScopeMindmap({
  featureTree,
  projectName,
  totalCost,
  onFeatureClick,
}: ScopeMindmapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [zoom, setZoom] = useState(1);
  const [hovered, setHovered] = useState<Laid | null>(null);

  // Build tree data
  const tree = useMemo(
    () => buildTree(featureTree, projectName, totalCost),
    [featureTree, projectName, totalCost],
  );

  // Set initial expanded state: root + all systems
  useEffect(() => {
    const init = new Set<string>(["root"]);
    tree.children.forEach((sys) => init.add(sys.id));
    setExpanded(init);
  }, [tree]);

  // Compute layout
  const { allNodes, allEdges, width, height } = useMemo(() => {
    if (expanded.size === 0) {
      return { allNodes: [], allEdges: [], width: 0, height: 0 };
    }

    const totalH = subH(tree, expanded);
    const yCenter = PADDING + totalH / 2;
    const laid = layoutNode(tree, PADDING, yCenter, expanded);

    const nodes = flatNodes(laid);

    // Shift to ensure no negative y
    const minY = Math.min(...nodes.map((n) => n.y));
    if (minY < PADDING) {
      const shift = PADDING - minY;
      nodes.forEach((n) => {
        n.y += shift;
      });
    }

    // Edges use the shifted positions (same object references)
    const edgeList = collectEdges(laid);

    let maxX = 0;
    let maxY = 0;
    for (const n of nodes) {
      maxX = Math.max(maxX, n.x + n.w);
      maxY = Math.max(maxY, n.y + n.h);
    }

    return {
      allNodes: nodes,
      allEdges: edgeList,
      width: maxX + PADDING,
      height: maxY + PADDING,
    };
  }, [tree, expanded]);

  // Toggle expand/collapse
  const handleToggle = useCallback(
    (id: string) => {
      if (id === "__all__") {
        setExpanded((prev) => {
          const allIds = new Set<string>(["root"]);
          const addAll = (node: TreeNode) => {
            allIds.add(node.id);
            node.children.forEach(addAll);
          };
          addAll(tree);

          if (prev.size >= allIds.size) {
            // Collapse to root + systems only
            const min = new Set<string>(["root"]);
            tree.children.forEach((s) => min.add(s.id));
            return min;
          }
          return allIds;
        });
        return;
      }
      setExpanded((prev) => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      });
    },
    [tree],
  );

  // Hover handler
  const handleHover = useCallback((node: Laid | null) => {
    setHovered(node);
  }, []);

  // Fit to view
  const fitToView = useCallback(() => {
    if (!containerRef.current || !width || !height) return;
    const cw = containerRef.current.clientWidth;
    const ch = containerRef.current.clientHeight;
    const sx = cw / width;
    const sy = ch / height;
    setZoom(Math.min(sx, sy, 1));
  }, [width, height]);

  // Auto fit on first render
  useEffect(() => {
    if (width > 0 && containerRef.current) {
      const cw = containerRef.current.clientWidth;
      if (width > cw) {
        const sx = cw / width;
        const sy = containerRef.current.clientHeight / height;
        setZoom(Math.min(sx, sy, 1));
      }
    }
  }, [width, height]);

  if (!featureTree.length) return null;

  return (
    <section id="scope-mindmap" className="mb-12 scroll-mt-8">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.4 }}
      >
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white flex items-center gap-2 mb-1">
          <Network className="size-5 text-indigo-500" />
          Scope Overview
        </h2>
        <p className="text-sm text-gray-400 dark:text-slate-500 mb-4">
          Visual map of all systems, modules, and features. Click nodes to
          explore.
        </p>

        <Card className="border-gray-200 dark:border-slate-700 bg-white dark:bg-[#1e293b] shadow-sm overflow-hidden">
          {/* Header bar */}
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-gray-100 dark:border-slate-700">
            <Legend />
            <div className="flex items-center gap-1">
              <button
                onClick={() => setZoom((z) => Math.max(0.3, +(z - 0.1).toFixed(1)))}
                className="p-1 rounded hover:bg-gray-100 dark:hover:bg-slate-700 text-gray-400"
              >
                <ZoomOut className="size-3.5" />
              </button>
              <span className="text-[10px] text-gray-400 w-8 text-center tabular-nums">
                {Math.round(zoom * 100)}%
              </span>
              <button
                onClick={() => setZoom((z) => Math.min(1.5, +(z + 0.1).toFixed(1)))}
                className="p-1 rounded hover:bg-gray-100 dark:hover:bg-slate-700 text-gray-400"
              >
                <ZoomIn className="size-3.5" />
              </button>
              <button
                onClick={fitToView}
                className="p-1 rounded hover:bg-gray-100 dark:hover:bg-slate-700 text-gray-400 ml-1"
                title="Fit to view"
              >
                <Maximize2 className="size-3.5" />
              </button>
            </div>
          </div>

          {/* Desktop tree */}
          <div className="hidden md:block">
            <div
              ref={containerRef}
              className="overflow-auto relative"
              style={{ maxHeight: 560 }}
            >
              <div
                style={{
                  width: width * zoom,
                  height: height * zoom,
                  position: "relative",
                  minWidth: "100%",
                  minHeight: 300,
                }}
              >
                <div
                  style={{
                    transform: `scale(${zoom})`,
                    transformOrigin: "0 0",
                    position: "relative",
                    width,
                    height,
                  }}
                >
                  {/* SVG edges */}
                  <svg
                    className="absolute inset-0 pointer-events-none"
                    width={width}
                    height={height}
                  >
                    {allEdges.map((edge) => (
                      <motion.path
                        key={edge.key}
                        d={bezier(edge.from, edge.to)}
                        fill="none"
                        stroke={edge.color}
                        strokeWidth={1.5}
                        strokeOpacity={0.35}
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.4, ease: "easeOut" }}
                      />
                    ))}
                  </svg>

                  {/* HTML nodes */}
                  {allNodes.map((node) => (
                    <NodeView
                      key={node.id}
                      node={node}
                      expanded={expanded}
                      onToggle={handleToggle}
                      onFeatureClick={onFeatureClick}
                      onHover={handleHover}
                    />
                  ))}

                  {/* Tooltip */}
                  {hovered && <MindmapTooltip node={hovered} />}
                </div>
              </div>
            </div>
          </div>

          {/* Mobile list */}
          <div className="md:hidden">
            <MobileTreeView tree={tree} onFeatureClick={onFeatureClick} />
          </div>
        </Card>
      </motion.div>
    </section>
  );
}
