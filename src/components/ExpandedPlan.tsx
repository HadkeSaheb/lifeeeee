import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { 
  ReactFlow, 
  Background, 
  useNodesState, 
  useEdgesState,
  ReactFlowProvider,
  useReactFlow,
  Panel,
  Position,
  Handle
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import dagre from 'dagre';
import { 
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer,
  PieChart, Pie, Cell, Tooltip as RechartsTooltip,
  BarChart, Bar, XAxis, YAxis, CartesianGrid
} from 'recharts';
import { ZoomIn, ZoomOut, RotateCcw, Shrink, Move, MousePointer2 } from 'lucide-react';

const COLORS = ['#06b6d4', '#8b5cf6', '#10b981', '#f59e0b', '#f43f5e'];

const ChartNode = ({ data }: any) => {
  const { plan } = data;

  const renderChart = () => {
    switch (plan.type) {
      case 'text':
        return (
          <div className="bg-[var(--card-surface)] border border-white/10 p-8 rounded-2xl w-[600px] shadow-2xl">
            <h3 className="text-2xl font-bold text-white mb-6">{plan.title}</h3>
            <ul className="space-y-4">
              {plan.textPoints?.map((point: string, idx: number) => (
                <li key={idx} className="flex items-start gap-4 text-zinc-300 text-lg">
                  <div className="w-2 h-2 rounded-full bg-cyan-500 mt-2.5 shrink-0" />
                  <span className="leading-relaxed">{point}</span>
                </li>
              ))}
            </ul>
          </div>
        );
      case 'radar':
        return (
          <div className="w-[800px] h-[600px] bg-[var(--card-surface)]/50 backdrop-blur-sm rounded-3xl p-8 border border-white/5">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="70%" data={plan.chartData}>
                <PolarGrid stroke="#3f3f46" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: '#a1a1aa', fontSize: 16 }} />
                <PolarRadiusAxis angle={30} domain={[0, 150]} tick={false} axisLine={false} />
                <Radar name="Balance" dataKey="value" stroke="#06b6d4" strokeWidth={3} fill="#06b6d4" fillOpacity={0.3} />
                <RechartsTooltip 
                  contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', color: '#f4f4f5', borderRadius: '8px' }}
                  itemStyle={{ color: '#06b6d4' }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        );
      case 'pie':
        return (
          <div className="w-[800px] h-[600px] flex flex-col items-center justify-center bg-[var(--card-surface)]/50 backdrop-blur-sm rounded-3xl p-8 border border-white/5">
            <ResponsiveContainer width="100%" height="80%">
              <PieChart>
                <Pie
                  data={plan.chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={120}
                  outerRadius={180}
                  paddingAngle={5}
                  dataKey="value"
                  stroke="none"
                >
                  {plan.chartData?.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <RechartsTooltip 
                  contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', color: '#f4f4f5', borderRadius: '8px' }}
                  itemStyle={{ color: '#e4e4e7' }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-wrap justify-center gap-6 mt-4">
              {plan.chartData?.map((entry: any, index: number) => (
                <div key={index} className="flex items-center gap-2 text-lg text-zinc-300 bg-black/40 px-4 py-2 rounded-xl border border-white/5">
                  <div className="w-4 h-4 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                  <span className="font-medium">{entry.subject}</span>
                  <span className="text-zinc-500 ml-2">{entry.value}</span>
                </div>
              ))}
            </div>
          </div>
        );
      case 'bar':
      case 'histogram':
        return (
          <div className="w-[1000px] h-[600px] bg-[var(--card-surface)]/50 backdrop-blur-sm rounded-3xl p-8 border border-white/5">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={plan.chartData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                <XAxis dataKey="subject" stroke="#71717a" fontSize={14} tickLine={false} axisLine={false} dy={10} />
                <YAxis stroke="#71717a" fontSize={14} tickLine={false} axisLine={false} dx={-10} />
                <RechartsTooltip 
                  cursor={{ fill: '#27272a', opacity: 0.4 }}
                  contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', color: '#f4f4f5', borderRadius: '8px' }}
                />
                <Bar dataKey="value" fill={plan.type === 'bar' ? '#8b5cf6' : '#f59e0b'} radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex items-center justify-center cursor-grab active:cursor-grabbing">
      {renderChart()}
    </div>
  );
};

const FlowNode = ({ data, targetPosition, sourcePosition }: any) => {
  return (
    <div className={`px-6 py-4 rounded-xl border-2 bg-[var(--card-surface)] backdrop-blur-md text-white font-bold text-center min-w-[180px] shadow-[0_0_20px_rgba(0,0,0,0.3)] transition-all ${data.colorClass}`}>
      <Handle type="target" position={targetPosition || Position.Top} className="opacity-0" />
      <div className="text-sm uppercase tracking-wider">{data.label}</div>
      {data.description && <div className="text-xs text-zinc-400 mt-1 font-normal">{data.description}</div>}
      <Handle type="source" position={sourcePosition || Position.Bottom} className="opacity-0" />
    </div>
  );
};

const nodeTypes = {
  chartNode: ChartNode,
  flowNode: FlowNode
};

const FlowControls = ({ title, subtitle, onClose }: { title: string, subtitle: string, onClose: () => void }) => {
  const { zoomIn, zoomOut, fitView } = useReactFlow();
  
  return (
    <>
      <Panel position="top-left" className="m-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <div className="w-5 h-5 border-2 border-current rounded-full border-t-transparent animate-spin-slow" />
          </div>
          <div>
            <h2 className="text-2xl font-black text-white tracking-tight uppercase italic">{title}</h2>
            <div className="text-emerald-400 text-xs font-mono tracking-widest uppercase">{subtitle} INTERACTIVE SYSTEM</div>
          </div>
        </div>
      </Panel>

      <Panel position="top-right" className="m-6 flex items-center gap-4">
        <div className="flex items-center bg-[var(--card-surface)] border border-white/10 rounded-xl p-1">
          <button onClick={() => zoomOut()} className="p-2 text-zinc-400 hover:text-white transition-colors"><ZoomOut size={18} /></button>
          <div className="px-3 text-xs font-mono text-emerald-400">100%</div>
          <button onClick={() => zoomIn()} className="p-2 text-zinc-400 hover:text-white transition-colors"><ZoomIn size={18} /></button>
          <div className="w-px h-4 bg-white/10 mx-1" />
          <button onClick={() => fitView({ duration: 800 })} className="p-2 text-zinc-400 hover:text-white transition-colors"><RotateCcw size={18} /></button>
        </div>
        <button onClick={onClose} className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 hover:bg-rose-500/20 transition-colors">
          <Shrink size={18} />
        </button>
      </Panel>

      <Panel position="bottom-left" className="m-6 flex flex-col gap-3">
        <div className="flex items-center gap-3 bg-[var(--card-surface)] border border-white/10 rounded-xl px-4 py-2 text-xs font-mono text-zinc-400">
          <Move size={14} className="text-emerald-400" />
          <span>BG: PAN / NODE: DRAG</span>
        </div>
        <div className="flex items-center gap-3 bg-[var(--card-surface)] border border-white/10 rounded-xl px-4 py-2 text-xs font-mono text-zinc-400">
          <MousePointer2 size={14} className="text-emerald-400" />
          <span>SCROLL: ZOOM</span>
        </div>
      </Panel>
    </>
  );
};

const getLayoutedElements = (nodes: any[], edges: any[], direction = 'TB') => {
  const dagreGraph = new dagre.graphlib.Graph();
  dagreGraph.setDefaultEdgeLabel(() => ({}));
  
  const isHorizontal = direction === 'LR';
  dagreGraph.setGraph({ rankdir: direction, nodesep: 80, ranksep: 120 });

  nodes.forEach((node) => {
    dagreGraph.setNode(node.id, { width: 200, height: 80 });
  });

  edges.forEach((edge) => {
    dagreGraph.setEdge(edge.source, edge.target);
  });

  dagre.layout(dagreGraph);

  nodes.forEach((node) => {
    const nodeWithPosition = dagreGraph.node(node.id);
    node.targetPosition = isHorizontal ? Position.Left : Position.Top;
    node.sourcePosition = isHorizontal ? Position.Right : Position.Bottom;
    
    node.position = {
      x: nodeWithPosition.x - 100,
      y: nodeWithPosition.y - 40,
    };

    return node;
  });

  return { nodes, edges };
};

export function ExpandedPlan({ plan, onClose }: { plan: any, onClose: () => void }) {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  useEffect(() => {
    let initialNodes: any[] = [];
    let initialEdges: any[] = [];

    if (['text', 'radar', 'pie', 'bar', 'histogram'].includes(plan.type)) {
      initialNodes = [
        {
          id: 'chart-1',
          type: 'chartNode',
          position: { x: 0, y: 0 },
          data: { plan },
          draggable: true,
        }
      ];
    } else if (plan.type === 'flow') {
      plan.nodes.forEach((n: any, i: number) => {
        initialNodes.push({
          id: n.id,
          type: 'flowNode',
          data: { 
            label: n.label, 
            status: n.status,
            colorClass: n.status === 'done' ? 'border-emerald-500 text-emerald-100 shadow-[0_0_15px_rgba(16,185,129,0.2)]' : 
                        n.status === 'active' ? 'border-cyan-500 text-cyan-100 shadow-[0_0_15px_rgba(6,182,212,0.2)]' : 
                        'border-zinc-700 text-zinc-300'
          }
        });
        if (i > 0) {
          initialEdges.push({
            id: `e${plan.nodes[i-1].id}-${n.id}`,
            source: plan.nodes[i-1].id,
            target: n.id,
            type: 'smoothstep',
            animated: n.status === 'active',
            style: { stroke: '#52525b', strokeWidth: 2 }
          });
        }
      });
      const layouted = getLayoutedElements(initialNodes, initialEdges, 'TB');
      initialNodes = layouted.nodes;
      initialEdges = layouted.edges;
    } else if (plan.type === 'tree' || plan.type === 'mindmap') {
      const direction = plan.type === 'mindmap' ? 'LR' : 'TB';
      
      plan.nodes.forEach((n: any) => {
        initialNodes.push({
          id: n.id,
          type: 'flowNode',
          data: {
            label: n.label,
            description: n.description,
            colorClass: plan.type === 'mindmap' ? 
              (n.id === 'center' ? 'border-emerald-500 text-emerald-100 shadow-[0_0_15px_rgba(16,185,129,0.2)]' : 'border-rose-500 text-rose-100 shadow-[0_0_15px_rgba(244,63,94,0.2)]') :
              'border-indigo-500 text-indigo-100 shadow-[0_0_15px_rgba(99,102,241,0.2)]'
          }
        });
        
        if (n.children) {
          n.children.forEach((childId: string) => {
            initialEdges.push({
              id: `e${n.id}-${childId}`,
              source: n.id,
              target: childId,
              type: 'smoothstep',
              style: { stroke: plan.type === 'mindmap' ? '#06b6d4' : '#6366f1', strokeWidth: 2, opacity: 0.5 }
            });
          });
        }
      });
      
      const layouted = getLayoutedElements(initialNodes, initialEdges, direction);
      initialNodes = layouted.nodes;
      initialEdges = layouted.edges;
    }

    setNodes(initialNodes);
    setEdges(initialEdges);
  }, [plan]);

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] bg-[var(--card-surface)] flex flex-col"
    >
      <ReactFlowProvider>
        <div className="flex-1 w-full h-full relative">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            nodeTypes={nodeTypes}
            fitView
            fitViewOptions={{ padding: 0.2 }}
            minZoom={0.1}
            maxZoom={4}
            proOptions={{ hideAttribution: true }}
            className="bg-[var(--card-surface)]"
          >
            <Background color="#27272a" gap={40} size={1} />
            <FlowControls title={plan.title} subtitle={plan.type} onClose={onClose} />
          </ReactFlow>
        </div>
      </ReactFlowProvider>
    </motion.div>
  );
}
