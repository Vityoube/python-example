const EMOJI = { wolf: "🐺", goat: "🐐", cabbage: "🥬", farmer: "🧑‍🌾" };

let gameState = null;
let selectedCargo = null; // item name or null

// ── Bootstrap ─────────────────────────────────────────────────────────────
async function loadState() {
  const res = await fetch("/api/state");
  gameState = await res.json();
  selectedCargo = null;
  render();
}

loadState();

// ── Actions ────────────────────────────────────────────────────────────────
async function crossRiver() {
  const res = await fetch("/api/cross", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ cargo: selectedCargo }),
  });
  const data = await res.json();

  if (data.error) {
    showToast(data.error);
    return;
  }

  gameState = data.state;
  selectedCargo = null;
  render();
}

async function resetGame() {
  const res = await fetch("/api/reset", { method: "POST" });
  const data = await res.json();
  gameState = data.state;
  selectedCargo = null;
  document.getElementById("win-overlay").classList.add("hidden");
  render();
}

// ── Selection ──────────────────────────────────────────────────────────────
function toggleCargo(item) {
  if (gameState.status !== "playing") return;
  selectedCargo = selectedCargo === item ? null : item;
  renderItems();
}

// ── Render ─────────────────────────────────────────────────────────────────
function render() {
  renderItems();
  renderBoat();
  document.getElementById("moves-count").textContent = gameState.moves;

  if (gameState.status === "won") {
    document.getElementById("win-moves").textContent = gameState.moves;
    document.getElementById("win-overlay").classList.remove("hidden");
  }
}

function renderItems() {
  const farmerSide = gameState.farmer_side;
  const playing = gameState.status === "playing";

  renderBank("left", gameState.left, farmerSide === "left", playing);
  renderBank("right", gameState.right, farmerSide === "right", playing);
}

function renderBank(side, items, hasFarmer, playing) {
  const container = document.getElementById(`${side}-items`);
  container.innerHTML = "";

  // Farmer card
  if (hasFarmer) {
    container.appendChild(makeCard("farmer", false, false));
  }

  // Item cards
  for (const item of items) {
    const isSelectable = hasFarmer && playing;
    const isSelected = selectedCargo === item;
    container.appendChild(makeCard(item, isSelectable, isSelected));
  }

  if (!hasFarmer && items.length === 0) {
    const empty = document.createElement("div");
    empty.className = "bank-label";
    empty.style.opacity = "0.45";
    empty.textContent = "empty";
    container.appendChild(empty);
  }
}

function makeCard(item, clickable, selected) {
  const card = document.createElement("div");
  card.className =
    "item-card" +
    (item === "farmer" ? " farmer" : "") +
    (clickable ? " clickable" : "") +
    (selected ? " selected" : "");
  card.innerHTML = `<span class="emoji">${EMOJI[item]}</span><span class="label">${item}</span>`;

  if (clickable && item !== "farmer") {
    card.addEventListener("click", () => toggleCargo(item));
  }
  return card;
}

function renderBoat() {
  const boat = document.getElementById("boat");
  const passengers = document.getElementById("boat-passengers");

  // Position hint via class
  boat.classList.toggle("on-left", gameState.farmer_side === "left");
  boat.classList.toggle("on-right", gameState.farmer_side === "right");

  // Show farmer (always in the boat conceptually)
  passengers.textContent = EMOJI.farmer;
}

// ── Toast ──────────────────────────────────────────────────────────────────
let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.remove("hidden");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add("hidden"), 3000);
}
