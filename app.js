const chatLog = document.getElementById("chatLog");
const chatInput = document.getElementById("chatInput");
const sendBtn = document.getElementById("sendBtn");
const summaryBtn = document.getElementById("summaryBtn");
const statusLine = document.getElementById("statusLine");

function addMessage(text, role, meta) {
  const wrapper = document.createElement("div");
  wrapper.className = `msg ${role}`;

  const bubble = document.createElement("div");
  bubble.className = "bubble";
  bubble.textContent = text;
  wrapper.appendChild(bubble);

  if (meta) {
    const metaEl = document.createElement("div");
    metaEl.className = "meta";
    metaEl.textContent = `Intent: ${meta.intent} | Entities: ${JSON.stringify(meta.entities)}`;
    wrapper.appendChild(metaEl);
  }

  chatLog.appendChild(wrapper);
  chatLog.scrollTop = chatLog.scrollHeight;
}

async function sendMessage() {
  const text = chatInput.value.trim();
  if (!text) {
    return;
  }
  addMessage(text, "user");
  chatInput.value = "";
  statusLine.textContent = "Thinking...";

  try {
    const res = await fetch("/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text })
    });
    const data = await res.json();
    addMessage(data.reply || "No response.", "bot", {
      intent: data.intent || "unknown",
      entities: data.entities || {}
    });
    statusLine.textContent = "Ready.";
  } catch (err) {
    addMessage("Something went wrong. (Please try again.)", "bot");
    statusLine.textContent = "Error contacting server.";
  }
}

async function loadSummary() {
  statusLine.textContent = "Loading graph summary...";
  try {
    const res = await fetch("/graph/summary");
    const data = await res.json();
    if (data.error) {
      statusLine.textContent = `Graph summary unavailable: ${data.error}`;
      return;
    }
    statusLine.textContent = `Graph: ${data.nodes} nodes, ${data.edges} edges.`;
  } catch (err) {
    statusLine.textContent = "Graph summary failed.";
  }
}

sendBtn.addEventListener("click", sendMessage);
chatInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    sendMessage();
  }
});
summaryBtn.addEventListener("click", loadSummary);

addMessage(
  "Welcome! Ask course questions or request graph status.",
  "bot",
  { intent: "system", entities: {} }
);
