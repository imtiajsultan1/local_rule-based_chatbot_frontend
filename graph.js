const graphCanvas = document.getElementById("graphCanvas");
const graphStatus = document.getElementById("graphStatus");
const refreshBtn = document.getElementById("refreshBtn");
let network = null;

function colorForType(type) {
  switch (type) {
    case "Course":
      return "#2f6f6d";
    case "Teacher":
      return "#e07a5f";
    case "Department":
      return "#3d405b";
    case "Semester":
      return "#81b29a";
    default:
      return "#6d6a65";
  }
}

function labelForNode(node) {
  if (node.type === "Course") {
    return `${node.props.code}\n${node.props.title}`;
  }
  if (node.props.name) {
    return node.props.name;
  }
  return node.type || "Node";
}

function renderFallbackGraph(data) {
  graphCanvas.innerHTML = "";
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const width = graphCanvas.clientWidth || 900;
  const height = graphCanvas.clientHeight || 600;
  svg.setAttribute("width", width);
  svg.setAttribute("height", height);
  svg.style.display = "block";

  const nodes = data.nodes || [];
  const edges = data.edges || [];
  if (!nodes.length) {
    graphStatus.textContent = "No graph data to render.";
    return;
  }
  const centerX = width / 2;
  const centerY = height / 2;
  const radius = Math.min(width, height) * 0.38;

  const positions = nodes.map((node, index) => {
    const angle = (index / nodes.length) * Math.PI * 2;
    return {
      id: node.id,
      x: centerX + radius * Math.cos(angle),
      y: centerY + radius * Math.sin(angle),
      label: labelForNode(node),
      color: colorForType(node.type)
    };
  });

  const positionMap = new Map(positions.map((pos) => [pos.id, pos]));

  edges.forEach((edge) => {
    const source = positionMap.get(edge.from);
    const target = positionMap.get(edge.to);
    if (!source || !target) {
      return;
    }
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", source.x);
    line.setAttribute("y1", source.y);
    line.setAttribute("x2", target.x);
    line.setAttribute("y2", target.y);
    line.setAttribute("stroke", "#b0a99d");
    line.setAttribute("stroke-width", "1");
    svg.appendChild(line);
  });

  positions.forEach((node) => {
    const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
    const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    circle.setAttribute("cx", node.x);
    circle.setAttribute("cy", node.y);
    circle.setAttribute("r", "18");
    circle.setAttribute("fill", node.color);
    group.appendChild(circle);

    const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
    text.setAttribute("x", node.x + 22);
    text.setAttribute("y", node.y + 4);
    text.setAttribute("font-size", "12");
    text.setAttribute("fill", "#1c1b19");
    text.textContent = node.label.replace("\n", " ");
    group.appendChild(text);
    svg.appendChild(group);
  });

  graphCanvas.appendChild(svg);
}

async function loadGraph() {
  graphStatus.textContent = "Loading graph...";
  try {
    const res = await fetch("/graph/export");
    const data = await res.json();
    if (data.error) {
      graphStatus.textContent = `Graph unavailable: ${data.error}`;
      return;
    }

    const nodeIdMap = new Map();
    const nodes = data.nodes.map((node) => {
      const safeId = `n-${node.id}`;
      nodeIdMap.set(node.id, safeId);
      nodeIdMap.set(String(node.id), safeId);
      return {
        id: safeId,
        label: labelForNode(node),
        color: colorForType(node.type),
        font: { color: "#ffffff" }
      };
    });

    const edges = data.edges
      .map((edge, index) => {
        const from = nodeIdMap.get(edge.source) || nodeIdMap.get(String(edge.source));
        const to = nodeIdMap.get(edge.target) || nodeIdMap.get(String(edge.target));
        if (!from || !to) {
          return null;
        }
        const edgeId = `e-${edge.id ?? "edge"}-${index}`;
        return {
          id: edgeId,
          from,
          to,
          label: edge.type,
          arrows: "to",
          font: { align: "middle", color: "#444" },
          color: { color: "#b0a99d" }
        };
      })
      .filter(Boolean);

    const options = {
      layout: {
        improvedLayout: true
      },
      physics: {
        enabled: true,
        stabilization: { iterations: 120 }
      }
    };

    const normalized = { nodes, edges };
    if (window.vis && window.vis.Network) {
      if (network) {
        network.destroy();
      }
      network = new vis.Network(
        graphCanvas,
        { nodes: new vis.DataSet(nodes), edges: new vis.DataSet(edges) },
        options
      );

      graphStatus.textContent = `Rendered ${nodes.length} nodes and ${edges.length} edges.`;
    } else {
      renderFallbackGraph(normalized);
      graphStatus.textContent = "Rendered with SVG fallback (vis-network not loaded).";
    }
  } catch (err) {
    console.error("Graph render failed", err);
    graphStatus.textContent = "Failed to load graph.";
  }
}

refreshBtn.addEventListener("click", loadGraph);
loadGraph();
