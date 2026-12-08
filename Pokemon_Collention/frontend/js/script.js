const POKE_API = "https://pokeapi.co/api/v2";
const BACKEND_API = "http://localhost:3000/api";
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
let team = [];
let selected = null;
let messageTimer;

// ---------- API REQUESTS ----------

async function getJSON(url) {
  const res = await fetch(url);

  if (!res.ok) {
    throw new Error(`Request failed: ${res.status}`);
  }

  return res.json();
}

async function sendRequest(url, method = "GET", body = null) {
  const options = {
    method,
    headers: {
      "Content-Type": "application/json",
    },
  };

  if (body !== null) {
    options.body = JSON.stringify(body);
  }

  const res = await fetch(url, options);

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.message || `Request failed: ${res.status}`);
  }

  return data;
}

// ---------- POKEMON DATA MAPPING ----------

function toPokemon(data) {
  return {
    id: data.id,
    name: data.name,
    image:
      data.sprites.other["official-artwork"].front_default ||
      data.sprites.front_default,
    types: data.types.map((t) => t.type.name),
    height: data.height / 10,
    weight: data.weight / 10,
  };
}

// Convert PostgreSQL data into frontend format
function mapTeamMember(data) {
  return {
    key: data.id,
    id: data.pokemon_id,
    name: data.name,
    nickname: data.nickname,
    image: data.image,
    types: data.types,
    height: Number(data.height),
    weight: Number(data.weight),
    notes: data.notes || "",
  };
}

// ---------- READ POKEMON FROM POKEAPI ----------

async function showPokemon(getUrls, paged) {
  $("message").textContent = "Loading...";
  $("list").innerHTML =
    '<div class="loader" aria-label="Loading"></div>';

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
      `${POKE_API}/pokemon?limit=${LIMIT}&offset=${offset}`
    );

    return data.results.map((p) => p.url);
  }, true);
}

function loadType(type) {
  showPokemon(async () => {
    const data = await getJSON(`${POKE_API}/type/${type}`);

    return data.pokemon
      .slice(0, LIMIT)
      .map((p) => p.pokemon.url);
  }, false);
}

// ---------- CARDS ----------

function makeCard(p) {
  const card = document.createElement("div");

  card.className = "card";
  card.style.setProperty("--color", COLORS[p.types[0]] || "#334");

  card.innerHTML = `
    <img src="${p.image}" alt="${p.name}">
    <h3>${p.name}</h3>
    <div>
      ${p.types.map((t) => `<span class="badge">${t}</span>`).join("")}
    </div>
    <p>${p.height} m &nbsp; | &nbsp; ${p.weight} kg</p>
  `;

  return card;
}

function addButton(card, text, action) {
  const button = document.createElement("button");

  button.textContent = text;
  button.onclick = action;

  card.appendChild(button);
}

// ---------- READ TEAM FROM POSTGRESQL ----------

async function loadTeam() {
  try {
    const data = await sendRequest(`${BACKEND_API}/team`);

    team = data.map(mapTeamMember);

    showTeam();

  } catch (error) {
    $("message").textContent =
      "Failed to load your team. Please check the backend server.";
    console.error(error);
  }
}

function showTeam() {
  $("total").textContent = team.length;

  $("team").innerHTML = team.length
    ? ""
    : "<p>Your team is empty. Add your first Pokemon!</p>";

  team.forEach((member) => {
    const card = makeCard(member);

    const info = document.createElement("p");

    info.textContent =
      `"${member.nickname}" - ${member.notes || "No notes"}`;

    card.appendChild(info);

    addButton(card, "View", () => viewMember(member));

    addButton(card, "Edit", () => openForm(member));

    addButton(card, "Delete", () => {
      selected = member;

      $("deleteText").textContent =
        `Remove ${member.nickname} from your collection?`;

      $("deleteDialog").showModal();
    });

    $("team").appendChild(card);
  });
}

// ---------- VIEW TEAM MEMBER ----------

function viewMember(m) {
  alert(`${m.name.toUpperCase()}
Nickname: ${m.nickname}
Notes: ${m.notes || "No notes"}
Type: ${m.types.join(", ")}
Height: ${m.height} m
Weight: ${m.weight} kg`);
}

// ---------- ADD AND EDIT FORM ----------

function openForm(p) {
  selected = p;

  $("formTitle").textContent =
    (p.key ? "Edit " : "Add ") + p.name;

  $("nickname").value = p.nickname || "";
  $("notes").value = p.notes || "";
  $("formError").textContent = "";

  $("dialog").showModal();
}

// ---------- CREATE AND UPDATE TEAM MEMBER ----------

$("teamForm").onsubmit = async (event) => {
  event.preventDefault();

  const nickname = $("nickname").value.trim();
  const notes = $("notes").value.trim();

  if (!nickname) {
    $("formError").textContent =
      "Please enter a nickname.";
    return;
  }

  const clean = nickname.replace(/[<>&"]/g, "");

  try {
    if (selected.key) {
      // UPDATE: Send PUT request to PostgreSQL backend

      await sendRequest(
        `${BACKEND_API}/team/${selected.key}`,
        "PUT",
        {
          nickname: clean,
          notes,
        }
      );

      await loadTeam();

      showMessage("Team member updated.");

    } else {
      // CREATE: Send POST request to PostgreSQL backend

      await sendRequest(
        `${BACKEND_API}/team`,
        "POST",
        {
          pokemon_id: selected.id,
          name: selected.name,
          nickname: clean,
          image: selected.image,
          types: selected.types,
          height: selected.height,
          weight: selected.weight,
          notes,
        }
      );

      await loadTeam();

      showMessage("Added to your team.");
    }

    $("dialog").close();

    $("team").parentElement.scrollIntoView({
      behavior: "smooth",
    });

  } catch (error) {
    $("formError").textContent = error.message;
    console.error(error);
  }
};

// ---------- DELETE TEAM MEMBER ----------

$("deleteNo").onclick = () => {
  $("deleteDialog").close();
};

$("deleteYes").onclick = async () => {
  if (!selected) return;

  try {
    await sendRequest(
      `${BACKEND_API}/team/${selected.key}`,
      "DELETE"
    );

    await loadTeam();

    showMessage("Removed from your collection.");

    $("deleteDialog").close();

    selected = null;

  } catch (error) {
    $("message").textContent = error.message;
    console.error(error);
  }
};

// ---------- SUCCESS MESSAGE ----------

function showMessage(text) {
  $("message").textContent = text;

  clearTimeout(messageTimer);

  messageTimer = setTimeout(() => {
    $("message").textContent = "";
  }, 5000);
}

// ---------- BUTTONS AND SEARCH ----------

$("cancel").onclick = () => {
  $("dialog").close();
};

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

  if (!word) {
    offset = 0;
    return loadPage();
  }

  showPokemon(
    async () => [
      `${POKE_API}/pokemon/${encodeURIComponent(word)}`,
    ],
    false
  );
};

// ---------- TYPE FILTERS ----------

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

  button.onclick = () => {
    offset = 0;

    if (type === "all") {
      loadPage();
    } else {
      loadType(type);
    }
  };

  $("types").appendChild(button);
});

// ---------- INITIAL LOAD ----------

loadTeam();
loadPage();