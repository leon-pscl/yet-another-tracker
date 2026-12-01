import { useMemo, useState } from "react";
import {
  sankey,
  sankeyJustify,
  sankeyLinkHorizontal,
  type SankeyNode,
} from "d3-sankey";
import { Header } from "../components/Header";
import { useApplications } from "../lib/ApplicationContext";
import { buildFlowLinks, flowNodeStates, type FlowLink } from "../lib/flow";
import { STATUSES, statusColumn } from "../lib/statuses";
import type { ApplicationType } from "../lib/applications";

type NodeDatum = { name: (typeof STATUSES)[number]; column: number; priority: number };
type LinkDatum = { source: string; target: string; value: number };

const W = 900;
const H = 460;
const NODE_W = 12;
const LEFT = 78;
const RIGHT = W - 116;

const controlClass =
  "rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-2 py-1.5 text-sm text-zinc-900 dark:text-zinc-100";

const nodeColors = [
  "fill-zinc-500 dark:fill-zinc-400",
  "fill-sky-500 dark:fill-sky-400",
  "fill-indigo-500 dark:fill-indigo-400",
  "fill-violet-500 dark:fill-violet-400",
  "fill-amber-500 dark:fill-amber-400",
  "fill-emerald-500 dark:fill-emerald-400",
  "fill-rose-500 dark:fill-rose-400",
];

const linkColors = [
  "stroke-zinc-500/30 dark:stroke-zinc-400/30",
  "stroke-sky-500/35 dark:stroke-sky-400/35",
  "stroke-indigo-500/35 dark:stroke-indigo-400/35",
  "stroke-violet-500/35 dark:stroke-violet-400/35",
  "stroke-amber-500/40 dark:stroke-amber-400/40",
  "stroke-emerald-500/40 dark:stroke-emerald-400/40",
  "stroke-rose-500/35 dark:stroke-rose-400/35",
];

const linkPath = sankeyLinkHorizontal<NodeDatum, LinkDatum>();

function buildLayout(links: FlowLink[]) {
  const nodes = flowNodeStates(links).map((name) => ({
    name,
    priority: STATUSES.indexOf(name),
    column: statusColumn(name),
  }));

  const generator = sankey<NodeDatum, LinkDatum>()
    .nodeId((node) => node.name)
    .nodeWidth(NODE_W)
    .nodePadding(22)
    .nodeSort((a, b) => a.priority - b.priority)
    .nodeAlign(sankeyJustify)
    .extent([
      [LEFT, 28],
      [RIGHT, H - 28],
    ]);

  const graph = generator({
    nodes,
    links: links.map((link) => ({ source: link.from, target: link.to, value: link.value })),
  });

  const step = (RIGHT - LEFT - NODE_W) / 6;
  graph.nodes.forEach((node) => {
    node.x0 = LEFT + node.column * step;
    node.x1 = node.x0 + NODE_W;
  });
  return graph;
}

export function Flow() {
  const { applications, loading, error } = useApplications();
  const [type, setType] = useState<"All" | ApplicationType>("All");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const links = useMemo(() => buildFlowLinks(applications, { type, from, to }), [applications, type, from, to]);
  const graph = useMemo(() => (links.length ? buildLayout(links) : null), [links]);

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <Header />
      <main className="mx-auto max-w-6xl px-4 py-6">
        <h1 className="mb-5 text-xl font-semibold text-zinc-900 dark:text-zinc-100">Application flow</h1>

        <div className="mb-4 flex flex-wrap gap-2">
          <select
            aria-label="Filter by type"
            className={controlClass}
            value={type}
            onChange={(e) => setType(e.target.value as "All" | ApplicationType)}
          >
            <option value="All">All types</option>
            <option value="internship">Internships</option>
            <option value="job">Jobs</option>
          </select>
          <label className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400">
            Applied from
            <input type="date" className={controlClass} value={from} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400">
            to
            <input type="date" className={controlClass} value={to} onChange={(e) => setTo(e.target.value)} />
          </label>
        </div>

        {error && (
          <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/20 dark:text-red-400">{error}</p>
        )}

        {loading ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Loading…</p>
        ) : !graph ? (
          <p className="rounded-xl border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
            No status transitions to show for these filters.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white p-2 dark:border-zinc-800 dark:bg-zinc-900">
            <svg
              viewBox={`0 0 ${W} ${H}`}
              className="h-auto w-full min-w-[760px]"
              role="img"
              aria-label="Sankey diagram of application status transitions"
            >
              {graph.links.map((link, index) => {
                const source = link.source as SankeyNode<NodeDatum, LinkDatum>;
                const target = link.target as SankeyNode<NodeDatum, LinkDatum>;
                return (
                  <path
                    key={`${source.name}-${target.name}-${index}`}
                    d={linkPath(link) ?? undefined}
                    className={`fill-none ${linkColors[statusColumn(source.name)]}`}
                    strokeWidth={Math.max(1, link.width ?? 1)}
                  >
                    <title>{source.name} → {target.name}: {link.value}</title>
                  </path>
                );
              })}
              {graph.nodes.map((node) => {
                const lastColumn = node.column === 6;
                return (
                  <g key={node.name}>
                    <rect
                      x={node.x0}
                      y={node.y0}
                      width={node.x1! - node.x0!}
                      height={Math.max(2, node.y1! - node.y0!)}
                      rx={2}
                      className={nodeColors[node.column]}
                    />
                    <text
                      x={lastColumn ? node.x0! - 8 : node.x1! + 8}
                      y={(node.y0! + node.y1!) / 2}
                      dominantBaseline="middle"
                      textAnchor={lastColumn ? "end" : "start"}
                      className="fill-zinc-700 text-[11px] dark:fill-zinc-300"
                    >
                      {node.name} ({node.value ?? 0})
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}

        <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
          Each band is a status change recorded in an application's history. Trashed applications are excluded. Scroll sideways on small screens.
        </p>
      </main>
    </div>
  );
}
