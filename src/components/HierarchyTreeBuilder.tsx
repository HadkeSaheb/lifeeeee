import React, { useState } from 'react';
import { 
  GitBranch, 
  Plus, 
  Trash2, 
  ChevronRight, 
  ChevronDown, 
  CornerDownRight, 
  FolderTree, 
  CircleDot,
  Layers
} from 'lucide-react';
import { PlanNode } from './Planning';

interface HierarchyTreeBuilderProps {
  nodes: PlanNode[];
  onChange: (updatedNodes: PlanNode[]) => void;
  defaultRootTitle?: string;
}

export function HierarchyTreeBuilder({ nodes, onChange, defaultRootTitle }: HierarchyTreeBuilderProps) {
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(new Set());

  // Toggle branch collapse/expand
  const toggleCollapse = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setCollapsedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Add child node to a given parent
  const handleAddChild = (parentId: string) => {
    const newId = `node_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const newNode: PlanNode = {
      id: newId,
      label: '',
      children: []
    };

    // Ensure parent has the new child ID
    let parentFound = false;
    const updated = nodes.map(n => {
      if (n.id === parentId) {
        parentFound = true;
        return {
          ...n,
          children: [...(n.children || []), newId]
        };
      }
      return n;
    });

    if (parentFound) {
      onChange([...updated, newNode]);
    } else {
      // Fallback: if parent not found, add as root
      onChange([...nodes, newNode]);
    }

    // Auto-expand parent if collapsed
    if (collapsedIds.has(parentId)) {
      setCollapsedIds(prev => {
        const next = new Set(prev);
        next.delete(parentId);
        return next;
      });
    }
  };

  // Add new root node
  const handleAddRoot = () => {
    const newId = `root_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const newRoot: PlanNode = {
      id: newId,
      label: defaultRootTitle || 'Core Strategy',
      children: []
    };
    onChange([...nodes, newRoot]);
  };

  // Update node label
  const handleUpdateLabel = (nodeId: string, label: string) => {
    onChange(nodes.map(n => n.id === nodeId ? { ...n, label } : n));
  };

  // Delete node and all its recursive descendants
  const handleDeleteNode = (nodeId: string) => {
    // 1. Gather all descendant IDs
    const toRemove = new Set<string>();
    const stack = [nodeId];
    while (stack.length > 0) {
      const curr = stack.pop()!;
      toRemove.add(curr);
      const currNode = nodes.find(n => n.id === curr);
      if (currNode?.children) {
        for (const childId of currNode.children) {
          if (!toRemove.has(childId)) {
            stack.push(childId);
          }
        }
      }
    }

    // 2. Filter out removed nodes and remove from parents' children array
    const remaining = nodes
      .filter(n => !toRemove.has(n.id))
      .map(n => ({
        ...n,
        children: n.children?.filter(cId => !toRemove.has(cId))
      }));

    if (remaining.length === 0) {
      // Always ensure at least one root node remains
      onChange([
        {
          id: 'root',
          label: defaultRootTitle || 'Core Strategy',
          children: []
        }
      ]);
    } else {
      onChange(remaining);
    }
  };

  // Calculate root nodes (nodes that are not children of any other node)
  const childIdSet = new Set<string>();
  nodes.forEach(n => {
    n.children?.forEach(cId => childIdSet.add(cId));
  });

  const rootNodes = nodes.filter(n => !childIdSet.has(n.id));

  // Compute maximum depth and total nodes count
  const calculateDepth = (nodeId: string, currentDepth = 0, visited = new Set<string>()): number => {
    if (visited.has(nodeId)) return currentDepth;
    visited.add(nodeId);
    const node = nodes.find(n => n.id === nodeId);
    if (!node || !node.children || node.children.length === 0) return currentDepth;
    let maxChildDepth = currentDepth;
    for (const cId of node.children) {
      const d = calculateDepth(cId, currentDepth + 1, new Set(visited));
      if (d > maxChildDepth) maxChildDepth = d;
    }
    return maxChildDepth;
  };

  const maxDepth = rootNodes.reduce((acc, root) => Math.max(acc, calculateDepth(root.id, 0)), 0);

  // Depth styling helper
  const getDepthBadge = (depth: number) => {
    if (depth === 0) {
      return {
        label: 'Root',
        bg: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40',
        icon: CircleDot
      };
    }
    if (depth === 1) {
      return {
        label: 'Branch',
        bg: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
        icon: CornerDownRight
      };
    }
    if (depth === 2) {
      return {
        label: 'Sub-branch',
        bg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
        icon: CornerDownRight
      };
    }
    return {
      label: `L${depth}`,
      bg: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
      icon: CornerDownRight
    };
  };

  // Recursive renderer for a node and its children
  const renderNode = (nodeId: string, depth = 0, visited = new Set<string>()): React.ReactNode => {
    if (visited.has(nodeId)) return null; // Avoid infinite loops
    visited.add(nodeId);

    const node = nodes.find(n => n.id === nodeId);
    if (!node) return null;

    const children = (node.children || [])
      .map(cId => nodes.find(n => n.id === cId))
      .filter((n): n is PlanNode => Boolean(n));

    const isCollapsed = collapsedIds.has(node.id);
    const badge = getDepthBadge(depth);
    const BadgeIcon = badge.icon;

    return (
      <div key={node.id} className="relative flex flex-col">
        {/* Node Card Row */}
        <div className="flex items-center gap-2 group/item">
          {/* Tree Connection Guide for Children */}
          {depth > 0 && (
            <div className="flex items-center text-zinc-600 shrink-0 select-none">
              <CornerDownRight size={15} className="text-zinc-500/70" />
            </div>
          )}

          {/* Node Wrapper Container */}
          <div className={`flex-1 flex items-center gap-2 p-2 sm:p-2.5 rounded-xl border transition-all ${
            depth === 0 
              ? 'bg-[var(--card-surface)] border-indigo-500/30 shadow-md shadow-indigo-500/5' 
              : depth === 1
                ? 'bg-[var(--card-surface)] border-white/10 hover:border-white/20'
                : 'bg-[var(--card-surface)] border-white/5 hover:border-white/15'
          }`}>
            {/* Collapse/Expand Toggle (if node has children) */}
            {children.length > 0 ? (
              <button
                type="button"
                onClick={(e) => toggleCollapse(node.id, e)}
                className="p-1 rounded text-zinc-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer shrink-0"
                title={isCollapsed ? 'Expand branch' : 'Collapse branch'}
              >
                {isCollapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
              </button>
            ) : (
              <div className="w-5 shrink-0" />
            )}

            {/* Depth Level Indicator Pill */}
            <div className={`px-2 py-0.5 rounded-md border text-[10px] font-mono font-bold uppercase tracking-wider flex items-center gap-1 shrink-0 ${badge.bg}`}>
              <BadgeIcon size={10} />
              <span>{badge.label}</span>
            </div>

            {/* Editable Label Input */}
            <input
              type="text"
              placeholder={depth === 0 ? "Root objective or system title..." : "Enter branch / milestone label..."}
              value={node.label}
              onChange={(e) => handleUpdateLabel(node.id, e.target.value)}
              className="flex-1 min-w-[140px] px-3 py-1.5 bg-black/40 border border-white/10 rounded-lg text-xs sm:text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500 transition-colors font-medium"
            />

            {/* Sub-branch count badge if has children */}
            {children.length > 0 && (
              <span className="text-[10px] font-mono text-zinc-500 hidden sm:inline-block shrink-0">
                {children.length} {children.length === 1 ? 'sub' : 'subs'}
              </span>
            )}

            {/* ACTION 1: Add Child (+) */}
            <button
              type="button"
              onClick={() => handleAddChild(node.id)}
              className="flex items-center gap-1 px-2.5 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 active:scale-95 text-emerald-300 border border-emerald-500/30 hover:border-emerald-500/50 rounded-lg text-xs font-mono font-semibold transition-all cursor-pointer shrink-0 shadow-sm"
              title="Add Child Sub-branch (+)"
            >
              <Plus size={13} strokeWidth={2.8} />
              <span className="hidden xs:inline">Add Child</span>
            </button>

            {/* ACTION 2: Delete */}
            <button
              type="button"
              onClick={() => handleDeleteNode(node.id)}
              className="p-1.5 text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 active:scale-95 rounded-lg border border-transparent hover:border-rose-500/20 transition-all cursor-pointer shrink-0"
              title="Delete node & sub-branches"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>

        {/* Children Nested Container (Unlimited Depth) */}
        {!isCollapsed && children.length > 0 && (
          <div className="relative ml-4 sm:ml-6 pl-3 sm:pl-4 border-l-2 border-dashed border-zinc-700/50 my-1.5 space-y-1.5">
            {children.map(child => renderNode(child.id, depth + 1, new Set(visited)))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="border border-white/10 rounded-2xl p-4 sm:p-5 bg-black/40 space-y-4">
      {/* Header with stats and quick add */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/10">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
            <FolderTree size={16} />
          </div>
          <div>
            <label className="text-xs font-mono uppercase tracking-wider text-indigo-300 font-bold block">
              Hierarchy Tree Architecture
            </label>
            <span className="text-[11px] text-zinc-400">
              Unlimited sub-branches and depth. Add child nodes anywhere.
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {/* Quick Metrics */}
          <div className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-[11px] font-mono text-zinc-300 flex items-center gap-2">
            <Layers size={13} className="text-indigo-400" />
            <span>{nodes.length} Nodes</span>
            <span className="text-zinc-600">•</span>
            <span>{maxDepth + 1} Levels Deep</span>
          </div>

          {/* Add Root Branch Button */}
          <button
            type="button"
            onClick={handleAddRoot}
            className="flex items-center gap-1 px-2.5 py-1 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded-lg text-xs font-mono transition-all cursor-pointer"
            title="Add another root node"
          >
            <Plus size={13} />
            <span>Root Node</span>
          </button>
        </div>
      </div>

      {/* Recursive Tree Container */}
      <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
        {rootNodes.length > 0 ? (
          rootNodes.map(root => renderNode(root.id, 0))
        ) : (
          <div className="flex flex-col items-center justify-center p-6 border border-dashed border-white/10 rounded-xl text-center">
            <GitBranch size={28} className="text-zinc-500 mb-2" />
            <p className="text-xs font-mono text-zinc-400">No hierarchy nodes present</p>
            <button
              type="button"
              onClick={handleAddRoot}
              className="mt-3 flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition-all cursor-pointer shadow-md"
            >
              <Plus size={14} />
              <span>Initialize Root Node</span>
            </button>
          </div>
        )}
      </div>

      {/* Quick Helpful Hint */}
      <div className="pt-2 text-[11px] font-mono text-zinc-400 border-t border-white/5 flex items-center justify-between">
        <span>Click <strong className="text-emerald-300 font-semibold">+ Add Child</strong> on any node to branch deeper indefinitely</span>
        <span className="text-zinc-400">Visualized in Full Canvas</span>
      </div>
    </div>
  );
}
