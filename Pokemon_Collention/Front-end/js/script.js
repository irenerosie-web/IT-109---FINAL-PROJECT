const API = "https://pokeapi.co/api/v2";
const LIMIT = 9;
const COLORS = {
  grass: "#2f6b24",
  fire: "#8a3419",
  water: "#1d4f86",
  electric: "#7a6410",
  poison: "#5b2d6e",
  bug: "#55661a",
  normal: "#55554a",
  psychic: "#8a2a55",
};
const $ = (id) => document.getElementById(id);

let offset = 0;
let team = JSON.parse(localStorage.getItem("team") || "[]"); // na-save nga team
let selected = null; // Pokemon nga gi-add o gi-edit

// ---------- READ gikan sa API (GET) ----------
async function getJSON(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(res.status);
  return res.json();
}

// Kuhaon lang ang fields nga atong gamiton (data mapping)
function toPokemon(data) {
  return {
    id: data.id,
    name: data.name,
    image:
      data.sprites.other["official-artwork"].front_default ||
      data.sprites.front_default,
    types: data.types.map((t) => t.type.name),
    height: data.height / 10, // decimetres -> metres
    weight: data.weight / 10, // hectograms -> kg
  };
}

async function showPokemon(getUrls, paged) {
  $("message").textContent = "Loading...";
  $("list").innerHTML = '<div class="loader" aria-label="Loading"></div>';
  $("prev").disabled = !paged || offset === 0;
  $("next").disabled = !paged;
  try {
    const urls = await getUrls();
    const results = await Promise.all(urls.map(getJSON));
    $("list").innerHTML = "";
    results.map(toPokemon).forEach((p) => {
      const card = makeCard(p);
      addButton(card, "Add to Team", () => openForm(p));
      $("list").appendChild(card);
    });
    if (!$("heroImg").getAttribute("src") && results.length) {
      $("heroImg").src = toPokemon(results[0]).image;
    }
    $("message").textContent = "";
  } catch (error) {
    $("list").innerHTML = "";
    $("message").textContent =
      "Not found or failed to load. Check the spelling and your internet.";
  }
}

function loadPage() {
  showPokemon(async () => {
    const data = await getJSON(
      `${API}/pokemon?limit=${LIMIT}&offset=${offset}`,
    );
    return data.results.map((p) => p.url);
  }, true);
}

function loadType(type) {
  showPokemon(async () => {
    const data = await getJSON(`${API}/type/${type}`);
    return data.pokemon.slice(0, LIMIT).map((p) => p.pokemon.url);
  }, false);
}

// ---------- Cards ----------
function makeCard(p) {
  const card = document.createElement("div");
  card.className = "card";
  card.style.setProperty("--color", COLORS[p.types[0]] || "#334");
  card.innerHTML = `
    <img src="${p.image}" alt="${p.name}">
    <h3>${p.name}</h3>
    <div>${p.types.map((t) => `<span class="badge">${t}</span>`).join("")}</div>
    <p>${p.height} m &nbsp; | &nbsp; ${p.weight} kg</p>`;
  return card;
}

function addButton(card, text, action) {
  const button = document.createElement("button");
  button.textContent = text;
  button.onclick = action;
  card.appendChild(button);
}

// ---------- CREATE, UPDATE, DELETE (sa browser ra, localStorage) ----------
let messageTimer;

function saveTeam(text) {
  localStorage.setItem("team", JSON.stringify(team));
  showTeam();
  $("message").textContent = text;

  // Mawala ang message human sa 5 segundos
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => {
    $("message").textContent = "";
  }, 5000); // 5000 = 5 seconds
}

function showTeam() {
  $("total").textContent = team.length; // Dashboard total
  $("team").innerHTML = team.length
    ? ""
    : "<p>Your team is empty. Add your first Pokemon!</p>";
  team.forEach((member) => {
    const card = makeCard(member);
    const info = document.createElement("p");
    info.textContent = `"${member.nickname}" - ${member.notes || "No notes"}`;
    card.appendChild(info);
    addButton(card, "View", () => viewMember(member)); // READ
    addButton(card, "Edit", () => openForm(member)); // UPDATE
    addButton(card, "Delete", () => {
      selected = member;
      $("deleteText").textContent =
        `Remove ${member.nickname} from your collection?`;
      $("deleteDialog").showModal();
    });
    $("team").appendChild(card);
  });
}

// READ: ipakita ang detalye sa usa ka member
function viewMember(m) {
  alert(`${m.name.toUpperCase()}
Nickname: ${m.nickname}
Notes: ${m.notes || "No notes"}
Type: ${m.types.join(", ")}
Height: ${m.height} m
Weight: ${m.weight} kg`);
}

function openForm(p) {
  selected = p;
  $("formTitle").textContent = (p.key ? "Edit " : "Add ") + p.name;
  $("nickname").value = p.nickname || "";
  $("notes").value = p.notes || "";
  $("formError").textContent = "";
  $("dialog").showModal();
}

$("teamForm").onsubmit = (event) => {
  event.preventDefault();
  const nickname = $("nickname").value.trim();
  const notes = $("notes").value.trim();

  // Validation
  if (!nickname) {
    $("formError").textContent = "Please enter a nickname.";
    return;
  }
  // Para dili mugana ang HTML tags sa nickname
  const clean = nickname.replace(/[<>&"]/g, "");

  if (selected.key) {
    // UPDATE
    team = team.map((m) =>
      m.key === selected.key ? { ...m, nickname: clean, notes } : m,
    );
    saveTeam("Team member updated.");
  } else {
    // CREATE
    team.push({ ...selected, key: Date.now(), nickname: clean, notes });
    saveTeam("Added to your team.");
  }
  $("dialog").close();
  // Adto sa My Team para makita ang View, Edit, Delete
  $("team").parentElement.scrollIntoView({ behavior: "smooth" });
};

// ---------- Buttons ug search ----------
// DELETE: mapadayon ra kung i-confirm
$("deleteNo").onclick = () => $("deleteDialog").close();
$("deleteYes").onclick = () => {
  team = team.filter((m) => m.key !== selected.key);
  saveTeam("Removed from your collection."); // i-refresh ang collection
  $("deleteDialog").close();
};

$("cancel").onclick = () => $("dialog").close();
$("prev").onclick = () => {
  offset -= LIMIT;
  loadPage();
};
$("next").onclick = () => {
  offset += LIMIT;
  loadPage();
};

$("searchForm").onsubmit = (event) => {
  event.preventDefault();
  const word = $("searchInput").value.trim().toLowerCase();
  if (!word) return loadPage();
  showPokemon(
    async () => [`${API}/pokemon/${encodeURIComponent(word)}`],
    false,
  );
};

[
  "all",
  "grass",
  "fire",
  "water",
  "electric",
  "poison",
  "bug",
  "normal",
  "psychic",
].forEach((type) => {
  const button = document.createElement("button");
  button.textContent = type;
  button.onclick = () => (type === "all" ? loadPage() : loadType(type));
  $("types").appendChild(button);
});

showTeam();
loadPage();
