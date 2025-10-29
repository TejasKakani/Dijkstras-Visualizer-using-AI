import React, { useState, useMemo } from 'react';

// --- Constants for Graph Data ---
// We'll define a static graph for this visualization.
const NODES = [
  { id: 'A', x: 100, y: 200 },
  { id: 'B', x: 250, y: 100 },
  { id: 'C', x: 250, y: 300 },
  { id: 'D', x: 400, y: 200 },
  { id: 'E', x: 550, y: 100 },
  { id: 'F', x: 550, y: 300 },
];

const EDGES = [
  { from: 'A', to: 'B', weight: 4 },
  { from: 'A', to: 'C', weight: 2 },
  { from: 'B', to: 'D', weight: 5 },
  { from: 'C', to: 'D', weight: 8 },
  { from: 'C', to: 'F', weight: 10 },
  { from: 'D', to: 'E', weight: 6 },
  { from: 'D', to: 'F', weight: 2 },
  { from: 'E', to: 'F', weight: 3 },
];

// Helper to get node by ID
const findNode = (id) => NODES.find(n => n.id === id);

// --- Priority Queue Implementation ---
// A simple min-priority queue for Dijkstra's
class PriorityQueue {
  constructor() {
    this.values = [];
  }

  enqueue(val, priority) {
    this.values.push({ val, priority });
    this.sort();
  }

  dequeue() {
    return this.values.shift();
  }

  sort() {
    this.values.sort((a, b) => a.priority - b.priority);
  }

  isEmpty() {
    return this.values.length === 0;
  }
}

// --- Main App Component ---
export default function App() {
  const [startNode, setStartNode] = useState(null);
  const [endNode, setEndNode] = useState(null);
  const [steps, setSteps] = useState([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [shortestPath, setShortestPath] = useState([]);
  const [message, setMessage] = useState("Select a Start and End node.");

  // Build adjacency list from edges
  const adjList = useMemo(() => {
    const list = new Map();
    NODES.forEach(node => list.set(node.id, []));
    EDGES.forEach(edge => {
      list.get(edge.from).push({ node: edge.to, weight: edge.weight });
      // For undirected graph, add the other direction
      list.get(edge.to).push({ node: edge.from, weight: edge.weight });
    });
    return list;
  }, []);

  // --- Dijkstra's Algorithm Logic ---
  const runDijkstra = () => {
    if (!startNode || !endNode) {
      setMessage("Please select both a start and end node.");
      return;
    }

    let distances = {};
    let prev = {};
    let pq = new PriorityQueue();
    let visited = new Set();
    let newSteps = [];
    let pathFound = false;

    // Initialization
    NODES.forEach(node => {
      distances[node.id] = Infinity;
      prev[node.id] = null;
    });

    distances[startNode] = 0;
    pq.enqueue(startNode, 0);

    // Initial state
    newSteps.push({
      distances: { ...distances },
      prev: { ...prev },
      visited: new Set(visited),
      pq: [...pq.values],
      currentNode: null,
      message: `Algorithm initialized. Start node: ${startNode}.`,
    });

    while (!pq.isEmpty()) {
      let { val: currentNode } = pq.dequeue();

      if (visited.has(currentNode)) {
        continue;
      }
      visited.add(currentNode);

      newSteps.push({
        distances: { ...distances },
        prev: { ...prev },
        visited: new Set(visited),
        pq: [...pq.values],
        currentNode: currentNode,
        message: `Visiting node ${currentNode}.`,
      });

      // Found the end node
      if (currentNode === endNode) {
        pathFound = true;
        break;
      }

      adjList.get(currentNode).forEach(neighbor => {
        if (!visited.has(neighbor.node)) {
          let newDist = distances[currentNode] + neighbor.weight;
          let neighborMsg = `Checking neighbor ${neighbor.node} of ${currentNode}.`;

          if (newDist < distances[neighbor.node]) {
            distances[neighbor.node] = newDist;
            prev[neighbor.node] = currentNode;
            pq.enqueue(neighbor.node, newDist);
            neighborMsg += ` New shorter distance found: ${newDist}.`;
          } else {
             neighborMsg += ` No shorter path found.`;
          }
          
          newSteps.push({
            distances: { ...distances },
            prev: { ...prev },
            visited: new Set(visited),
            pq: [...pq.values],
            currentNode: currentNode,
            currentNeighbor: neighbor.node,
            message: neighborMsg,
          });
        }
      });
    }

    // Reconstruct path
    let path = [];
    if (pathFound) {
      let current = endNode;
      while (current) {
        path.unshift(current);
        current = prev[current];
      }
      setShortestPath(path);
      setMessage(`Shortest path found! Cost: ${distances[endNode]}`);
    } else {
      setShortestPath([]);
      setMessage(`No path found from ${startNode} to ${endNode}.`);
    }

    newSteps.push({
      distances: { ...distances },
      prev: { ...prev },
      visited: new Set(visited),
      pq: [],
      currentNode: null,
      message: pathFound ? `Path found: ${path.join(' -> ')}. Total cost: ${distances[endNode]}.` : "Algorithm finished. No path found.",
    });

    setSteps(newSteps);
    setCurrentStep(0);
  };

  // --- Event Handlers ---
  const handleNodeClick = (nodeId) => {
    if (steps.length > 0) return; // Don't change nodes while running

    if (!startNode) {
      setStartNode(nodeId);
      setMessage(`Start node set to ${nodeId}. Select an end node.`);
    } else if (!endNode && nodeId !== startNode) {
      setEndNode(nodeId);
      setMessage(`End node set to ${nodeId}. Press 'Run' to start.`);
    } else if (nodeId === startNode) {
      setStartNode(null);
      setMessage("Start node cleared. Select a start node.");
    } else if (nodeId === endNode) {
      setEndNode(null);
      setMessage("End node cleared. Select an end node.");
    }
  };

  const reset = () => {
    setStartNode(null);
    setEndNode(null);
    setSteps([]);
    setCurrentStep(0);
    setShortestPath([]);
    setMessage("Select a Start and End node.");
  };

  const nextStep = () => {
    setCurrentStep(s => Math.min(s + 1, steps.length - 1));
  };

  const prevStep = () => {
    setCurrentStep(s => Math.max(s - 1, 0));
  };

  // --- Render Helper Data ---
  const currentData = steps[currentStep] || {
    distances: {},
    prev: {},
    visited: new Set(),
    pq: [],
    currentNode: null,
  };
  
  const getEdgeStyle = (from, to) => {
     for(let i = 0; i < shortestPath.length - 1; i++) {
        if((shortestPath[i] === from && shortestPath[i+1] === to) || (shortestPath[i] === to && shortestPath[i+1] === from)) {
             return "stroke-purple-600 stroke-[4px]";
        }
     }
     
     if(currentData.currentNode === from && currentData.currentNeighbor === to) {
        return "stroke-blue-500 stroke-[3px]";
     }
     
     if(currentData.currentNode === to && currentData.currentNeighbor === from) {
        return "stroke-blue-500 stroke-[3px]";
     }
     
     return "stroke-gray-400 stroke-2";
  };
  
  const getNodeColor = (nodeId) => {
    if (shortestPath.includes(nodeId)) {
      return "fill-purple-600";
    }
    if (nodeId === currentData.currentNode) {
      return "fill-blue-500";
    }
    if (currentData.visited.has(nodeId)) {
      return "fill-green-500";
    }
    if (currentData.pq.some(item => item.val === nodeId)) {
      return "fill-yellow-400";
    }
    if (nodeId === startNode) {
      return "fill-orange-500";
    }
    if (nodeId === endNode) {
      return "fill-red-500";
    }
    return "fill-gray-300";
  };

  return (
    <div className="flex flex-col lg:flex-row h-screen bg-gray-900 text-white font-sans p-4 gap-4">
      {/* --- Left Panel: Controls & Info --- */}
      <div className="w-full lg:w-1/3 bg-gray-800 rounded-lg shadow-xl p-6 flex flex-col gap-4 overflow-hidden">
        <h1 className="text-3xl font-bold text-center text-purple-400">Dijkstra's Visualizer</h1>
        
        {/* Controls */}
        <div className="grid grid-cols-2 gap-4">
          <button
            onClick={runDijkstra}
            disabled={!startNode || !endNode || steps.length > 0}
            className="w-full p-3 bg-green-600 rounded-lg font-semibold hover:bg-green-500 disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors"
          >
            Run Dijkstra
          </button>
          <button
            onClick={reset}
            className="w-full p-3 bg-red-600 rounded-lg font-semibold hover:bg-red-500 transition-colors"
          >
            Reset
          </button>
        </div>

        {/* Step Navigation */}
        <div className="grid grid-cols-2 gap-4">
          <button
            onClick={prevStep}
            disabled={currentStep === 0}
            className="w-full p-3 bg-gray-700 rounded-lg font-semibold hover:bg-gray-600 disabled:bg-gray-900 disabled:text-gray-500 transition-colors"
          >
            &lt; Prev Step
          </button>
          <button
            onClick={nextStep}
            disabled={currentStep >= steps.length - 1}
            className="w-full p-3 bg-gray-700 rounded-lg font-semibold hover:bg-gray-600 disabled:bg-gray-900 disabled:text-gray-500 transition-colors"
          >
            Next Step &gt;
          </button>
        </div>
        
        <p className="text-center text-gray-300 text-sm h-12">
          Step {steps.length > 0 ? currentStep + 1 : 0} of {steps.length}
        </p>

        {/* Message Box */}
        <div className="bg-gray-900 rounded-lg p-4 min-h-[100px] flex items-center justify-center">
          <p className="text-center text-purple-300">{steps[currentStep]?.message || message}</p>
        </div>

        {/* Legend */}
        <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm mt-4">
          <div className="flex items-center gap-2"><div className="w-4 h-4 rounded-full bg-orange-500"></div>Start Node</div>
          <div className="flex items-center gap-2"><div className="w-4 h-4 rounded-full bg-red-500"></div>End Node</div>
          <div className="flex items-center gap-2"><div className="w-4 h-4 rounded-full bg-blue-500"></div>Current Node</div>
          <div className="flex items-center gap-2"><div className="w-4 h-4 rounded-full bg-green-500"></div>Visited Node</div>
          <div className="flex items-center gap-2"><div className="w-4 h-4 rounded-full bg-yellow-400"></div>In Priority Queue</div>
          <div className="flex items-center gap-2"><div className="w-4 h-4 rounded-full bg-purple-600"></div>Shortest Path</div>
        </div>

        {/* Distance Table */}
        <div className="flex-grow overflow-y-auto mt-4">
          <h3 className="text-xl font-semibold mb-2 text-center">Distances</h3>
          <table className="w-full text-left table-auto">
            <thead className="bg-gray-700">
              <tr>
                <th className="p-2 rounded-tl-lg">Node</th>
                <th className="p-2">Distance</th>
                <th className="p-2 rounded-tr-lg">Previous</th>
              </tr>
            </thead>
            <tbody className="bg-gray-800">
              {NODES.map(node => (
                <tr key={node.id} className="border-t border-gray-700">
                  <td className="p-2 font-mono font-bold">{node.id}</td>
                  <td className="p-2 font-mono">
                    {currentData.distances[node.id] === Infinity ? '∞' : currentData.distances[node.id]}
                  </td>
                  <td className="p-2 font-mono">
                    {currentData.prev[node.id] || 'null'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* --- Right Panel: Graph Visualization --- */}
      <div className="w-full lg:w-2/3 bg-gray-800 rounded-lg shadow-xl p-4">
        <svg viewBox="0 0 650 400" className="w-full h-full">
          <defs>
            <marker
              id="arrowhead"
              markerWidth="10"
              markerHeight="7"
              refX="9.5"
              refY="3.5"
              orient="auto"
            >
              <polygon points="0 0, 10 3.5, 0 7" fill="#888" />
            </marker>
          </defs>
          
          {/* Render Edges */}
          {EDGES.map((edge, i) => {
            const fromNode = findNode(edge.from);
            const toNode = findNode(edge.to);
            const midX = (fromNode.x + toNode.x) / 2;
            const midY = (fromNode.y + toNode.y) / 2;
            
            return (
              <g key={`${edge.from}-${edge.to}`}>
                <line
                  x1={fromNode.x}
                  y1={fromNode.y}
                  x2={toNode.x}
                  y2={toNode.y}
                  className={`transition-all duration-300 ${getEdgeStyle(edge.from, edge.to)}`}
                  // markerEnd="url(#arrowhead)" // Uncomment for directed graph
                />
                <text
                  x={midX}
                  y={midY - 5}
                  fill="white"
                  fontSize="14px"
                  textAnchor="middle"
                  className="font-bold"
                >
                  {edge.weight}
                </text>
              </g>
            );
          })}
          
          {/* Render Nodes */}
          {NODES.map(node => (
            <g 
              key={node.id} 
              onClick={() => handleNodeClick(node.id)}
              className="cursor-pointer"
            >
              <circle
                cx={node.x}
                cy={node.y}
                r="20"
                className={`transition-all duration-300 ${getNodeColor(node.id)}`}
                stroke="#FFF"
                strokeWidth="2"
              />
              <text
                x={node.x}
                y={node.y + 5}
                textAnchor="middle"
                fill="black"
                fontSize="18px"
                className="font-bold select-none"
              >
                {node.id}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}

