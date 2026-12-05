import React, { useMemo } from 'react';
import dagre from 'dagre';
import { GitBranch, Layers } from 'lucide-react';
import { PlanNode } from './Planning';

interface HierarchyTreeThumbnailProps {
  nodes?: PlanNode[];
  title?: string;
  planId?: string | number;
}

interface LayoutNode {
  id: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  depth: number;
}

interface LayoutEdge {
  id: string;
  source: string;
  target: string;
  points: { x: number; y: number }[];
}

export function HierarchyTreeThumbnail({ nodes = [], title = 'Strategy', planId = 'tree' }: HierarchyTreeThumbnailProps) {
  const { layoutNodes, layoutEdges, bounds, totalNodes, maxDepth } = useMemo(() => {
    const rawNodes = nodes && nodes.length > 0 ? nodes : [
      { id: 'root', label: title || 'Core Strategy', children: [] }
    ];

    const validIdSet = new Set(rawNodes.map(n => n.id));
    const childIdSet = new Set<string>();
    rawNodes.forEach(n => {
      n.children?.forEach(cId => {
        if (validIdSet.has(cId)) childIdSet.add(cId);
      });
    });

    // Identify root nodes (nodes that are not child of any valid node)
    const rootNodes = rawNodes.filter(n => !childIdSet.has(n.id));
    const effectiveRoots = rootNodes.length > 0 ? rootNodes : [rawNodes[0]];

    // Calculate node depths
    const depthMap = new Map<string, number>();
    const calcDepth = (nodeId: string, d = 0, visited = new Set<string>()) => {
      if (visited.has(nodeId)) return;
      visited.add(nodeId);
      const currD = depthMap.get(nodeId);
      if (currD === undefined || d > currD) {
        depthMap.set(nodeId, d);
      }
      const node = rawNodes.find(n => n.id === nodeId);
      node?.children?.forEach(cId => {
        if (validIdSet.has(cId)) calcDepth(cId, d + 1, new Set(visited));
      });
    };

    effectiveRoots.forEach(r => calcDepth(r.id, 0));

    // Fallback for any unreachable nodes
    rawNodes.forEach(n => {
      if (!depthMap.has(n.id)) depthMap.set(n.id, 1);
    });

    // Dagre Graph Setup
    const g = new dagre.graphlib.Graph();
    g.setGraph({
      rankdir: 'TB',
      nodesep: 24,
      ranksep: 34,
      marginx: 24,
      marginy: 20
    });
    g.setDefaultEdgeLabel(() => ({}));

    // Add nodes to Dagre
    rawNodes.forEach(node => {
      const depth = depthMap.get(node.id) || 0;
      let width = 90;
      let height = 28;

      if (depth === 0) {
        width = 105;
        height = 30;
      } else if (depth === 1) {
        width = 88;
        height = 26;
      } else {
        width = 78;
        height = 24;
      }

      g.setNode(node.id, {
        label: node.label || 'Node',
        width,
        height
      });
    });

    // Add edges to Dagre
    rawNodes.forEach(node => {
      node.children?.forEach(cId => {
        if (validIdSet.has(cId)) {
          g.setEdge(node.id, cId);
        }
      });
    });

    dagre.layout(g);

    const graphBounds = g.graph();
    const width = Math.max(graphBounds.width || 280, 260);
    const height = Math.max(graphBounds.height || 140, 140);

    const computedNodes: LayoutNode[] = rawNodes.map(node => {
      const dagreNode = g.node(node.id) || { x: width / 2, y: height / 2, width: 80, height: 26 };
      return {
        id: node.id,
        label: node.label || 'Branch',
        x: dagreNode.x,
        y: dagreNode.y,
        width: dagreNode.width,
        height: dagreNode.height,
        depth: depthMap.get(node.id) || 0
      };
    });

    const computedEdges: LayoutEdge[] = [];
    rawNodes.forEach(node => {
      node.children?.forEach(cId => {
        if (validIdSet.has(cId)) {
          const edgeData = g.edge(node.id, cId);
          if (edgeData && edgeData.points) {
            computedEdges.push({
              id: `edge_${node.id}_${cId}`,
              source: node.id,
              target: cId,
              points: edgeData.points
            });
          }
        }
      });
    });

    let maxD = 0;
    depthMap.forEach(d => {
      if (d > maxD) maxD = d;
    });

    return {
      layoutNodes: computedNodes,
      layoutEdges: computedEdges,
      bounds: { width, height },
      totalNodes: rawNodes.length,
      maxDepth: maxD
    };
  }, [nodes, title]);

  // Truncate node label to fit inside card pill
  const truncateLabel = (text: string, maxChars: number) => {
    if (!text) return 'Branch';
    return text.length > maxChars ? `${text.substring(0, maxChars - 1)}…` : text;
  };

  // Generate smooth connector path from Dagre points
  const getEdgePath = (points: { x: number; y: number }[]) => {
    if (!points || points.length === 0) return '';
    if (points.length === 2) {
      const [p1, p2] = points;
      const midY = (p1.y + p2.y) / 2;
      return `M ${p1.x} ${p1.y} C ${p1.x} ${midY}, ${p2.x} ${midY}, ${p2.x} ${p2.y}`;
    }
    const [start, ...rest] = points;
    const end = rest[rest.length - 1];
    const midY = (start.y + end.y) / 2;
    return `M ${start.x} ${start.y} C ${start.x} ${midY}, ${end.x} ${midY}, ${end.x} ${end.y}`;
  };

  const patternId = `tree-grid-${planId}`;

  return (
    <div className="h-[200px] w-full mt-2 relative overflow-hidden rounded-2xl border border-white/10 bg-[var(--card-surface)]/90 group/tree shadow-inner">
      {/* SVG Canvas for Tree Diagram */}
      <svg
        viewBox={`0 0 ${bounds.width} ${bounds.height}`}
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-full p-2 select-none"
      >
        <defs>
          {/* Dot grid background pattern */}
          <pattern id={patternId} width="16" height="16" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="0.8" fill="#ffffff" fillOpacity="0.08" />
          </pattern>

          {/* Root node gradient */}
          <linearGradient id={`grad-root-${planId}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#312e81" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#1e1b4b" stopOpacity="0.95" />
          </linearGradient>

          {/* Branch node gradient */}
          <linearGradient id={`grad-branch-${planId}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0f172a" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#020617" stopOpacity="0.95" />
          </linearGradient>

          {/* Glow filter for edges */}
          <filter id={`glow-${planId}`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* Blueprint background grid */}
        <rect width={bounds.width} height={bounds.height} fill={`url(#${patternId})`} />

        {/* Tree Connector Edges */}
        <g className="edges">
          {layoutEdges.map(edge => {
            const pathData = getEdgePath(edge.points);
            const startPt = edge.points[0];
            const endPt = edge.points[edge.points.length - 1];

            return (
              <g key={edge.id} className="transition-opacity">
                {/* Glow underlay */}
                <path
                  d={pathData}
                  fill="none"
                  stroke="#6366f1"
                  strokeWidth="3.5"
                  strokeOpacity="0.15"
                  strokeLinecap="round"
                />
                {/* Crisp edge path */}
                <path
                  d={pathData}
                  fill="none"
                  stroke="#6366f1"
                  strokeWidth="1.8"
                  strokeOpacity="0.75"
                  strokeLinecap="round"
                />
                {/* Connection points / junctions */}
                {startPt && (
                  <circle cx={startPt.x} cy={startPt.y} r="2.2" fill="#818cf8" />
                )}
                {endPt && (
                  <circle cx={endPt.x} cy={endPt.y} r="2.2" fill="#38bdf8" />
                )}
              </g>
            );
          })}
        </g>

        {/* Tree Nodes */}
        <g className="nodes">
          {layoutNodes.map(node => {
            const isRoot = node.depth === 0;
            const isLevel1 = node.depth === 1;
            const x = node.x - node.width / 2;
            const y = node.y - node.height / 2;

            let strokeColor = 'rgba(255, 255, 255, 0.2)';
            let fillColor = `url(#grad-branch-${planId})`;
            let textColor = '#cbd5e1';
            let strokeWidth = 1.2;
            let fontSize = 9.5;
            let maxLabelChars = 11;

            if (isRoot) {
              strokeColor = '#818cf8';
              fillColor = `url(#grad-root-${planId})`;
              textColor = '#f8fafc';
              strokeWidth = 1.6;
              fontSize = 10.5;
              maxLabelChars = 13;
            } else if (isLevel1) {
              strokeColor = '#06b6d4';
              strokeWidth = 1.3;
              textColor = '#f1f5f9';
              fontSize = 9.5;
              maxLabelChars = 11;
            } else {
              strokeColor = '#a855f7';
              strokeWidth = 1;
              textColor = '#e2e8f0';
              fontSize = 8.5;
              maxLabelChars = 10;
            }

            return (
              <g key={node.id} className="transition-transform duration-200">
                {/* Node Box */}
                <rect
                  x={x}
                  y={y}
                  width={node.width}
                  height={node.height}
                  rx={isRoot ? 8 : 6}
                  fill={fillColor}
                  stroke={strokeColor}
                  strokeWidth={strokeWidth}
                  className="filter drop-shadow-md"
                />

                {/* Depth accent tag on root */}
                {isRoot && (
                  <circle
                    cx={x + 10}
                    cy={y + node.height / 2}
                    r="2.5"
                    fill="#38bdf8"
                  />
                )}

                {/* Node Text Label */}
                <text
                  x={isRoot ? node.x + 3 : node.x}
                  y={node.y + (fontSize * 0.35)}
                  textAnchor="middle"
                  fill={textColor}
                  fontSize={fontSize}
                  fontFamily="system-ui, -apple-system, sans-serif"
                  fontWeight={isRoot ? '700' : '600'}
                  className="select-none tracking-tight"
                >
                  {truncateLabel(node.label, maxLabelChars)}
                </text>
              </g>
            );
          })}
        </g>
      </svg>

      {/* Floating Info Overlay Badges */}
      <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 pointer-events-none">
        <span className="px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-md border border-white/10 text-[9px] font-mono text-zinc-400 flex items-center gap-1">
          <GitBranch size={10} className="text-indigo-400" />
          <span>{totalNodes} {totalNodes === 1 ? 'Node' : 'Nodes'}</span>
        </span>
      </div>

      <div className="absolute bottom-2 left-2.5 flex items-center gap-1.5 pointer-events-none">
        <span className="px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-md border border-white/10 text-[9px] font-mono text-indigo-300 flex items-center gap-1">
          <Layers size={10} />
          <span>{maxDepth + 1} {maxDepth === 0 ? 'Level' : 'Levels'}</span>
        </span>
      </div>

      {/* Hint on bottom right */}
      <div className="absolute bottom-2 right-2.5 text-[9px] font-mono text-zinc-500 group-hover/tree:text-indigo-300 transition-colors pointer-events-none flex items-center gap-1">
        <span>Canvas View →</span>
      </div>
    </div>
  );
}
