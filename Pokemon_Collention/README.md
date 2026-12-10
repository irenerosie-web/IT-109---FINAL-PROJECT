# Pokémon Team Builder

A web application for browsing Pokémon and managing a personal collection. Pokémon data comes from the [PokéAPI](https://pokeapi.co/docs/v2), and the user's collection is stored in a PostgreSQL database through a Node.js and Express.js backend.

Final project for **ITE 109: Systems Integration and Architecture**, Caraga State University, A.Y. 2026-2027.

## Team

| Member              |
| ------------------- |
| Andrea Marx C. Cago |
| Rowella J. Consigna |
| Irene Rose T. Idea  |

Submitted to: Mary Abigail D. Soliva

## Features

- Browse Pokémon (name, image, type, height, weight)
- Search by name or number
- Filter by type (Grass, Fire, Water, Electric, Poison, Bug, Normal, Psychic)
- Pagination (Next and Previous)
- Add a Pokémon to your collection with a nickname and notes
- View, edit, and delete saved Pokémon (with a delete confirmation dialog)
- Loading indicator, success and error messages, and input validation

## Tech Stack

| Layer        | Technology                                           |
| ------------ | ---------------------------------------------------- |
| Frontend     | HTML, CSS, JavaScript                                |
| Backend      | Node.js, Express.js                                  |
| Database     | PostgreSQL                                           |
| External API | PokéAPI                                              |
| Tools        | Visual Studio Code, Postman, pgAdmin, Git and GitHub |

## How It Works

```
Frontend (HTML, CSS, JavaScript) ---> PokéAPI                 (GET only: Pokémon data)
Frontend (HTML, CSS, JavaScript) ---> Backend (Express.js) ---> PostgreSQL   (the collection)
```

1. The frontend gets Pokémon information directly from the PokéAPI. The PokéAPI only supports `GET`.
2. When the user adds, views, edits, or deletes a saved Pokémon, the frontend sends a request to our own Express.js backend.
3. The backend runs the matching SQL query on PostgreSQL and returns JSON.
4. The frontend updates the screen.

## Project Structure

```
Pokemon_Collention/
├── backend/
│   ├── routes/
│   │   └── teamRoutes.js    # CRUD routes for /api/team
│   ├── server.js            # Express server and database connection
│   ├── package.json
│   ├── .env                 # your database settings (not shared)
│   └── .gitignore
├── frontend/
│   ├── css/style.css
│   ├── js/script.js         # PokéAPI and backend requests, UI logic
│   └── index.html
└── README.md
```

## Setup

### Requirements

- [Node.js and npm](https://nodejs.org/)
- [PostgreSQL](https://www.postgresql.org/)
- Visual Studio Code with the **Live Server** extension
- A web browser and an internet connection (for the PokéAPI)

### 1. Create the database

In pgAdmin or `psql`, create a database named `pokemon_team_builder`, then run:

```sql
CREATE TABLE pokemon_team (
  id          SERIAL PRIMARY KEY,
  pokemon_id  INTEGER NOT NULL,
  name        VARCHAR(100) NOT NULL,
  nickname    VARCHAR(100) NOT NULL,
  image       TEXT,
  types       TEXT[] NOT NULL,
  height      NUMERIC(6,2),
  weight      NUMERIC(6,2),
  notes       TEXT,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### 2. Configure the backend

Create a file named `.env` inside the `backend` folder:

```
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=
DB_NAME=pokemon_team_builder
PORT=3000
```

Use your own PostgreSQL password. **Never commit `.env` to GitHub.** Make sure `.gitignore` contains:

```
.env
node_modules/
```

### 3. Install and start the backend

```bash
cd backend
npm install
node server.js
```

You should see: `Server is running on http://localhost:3000`. Keep this terminal open.

### 4. Open the frontend

In VS Code, right-click `frontend/index.html` and choose **Open with Live Server**. The app opens at `http://127.0.0.1:5500/...`.

### 5. Check that everything is connected

| Open in the browser                 | Expected result                        |
| ----------------------------------- | -------------------------------------- |
| `http://localhost:3000/`            | `Pokemon Team Builder API is running!` |
| `http://localhost:3000/api/test-db` | `PostgreSQL connected successfully!`   |
| `http://localhost:3000/api/team`    | `[]` or your saved Pokémon             |

## Backend API

Base URL: `http://localhost:3000`

| Method | Endpoint        | Description                      | Success |
| ------ | --------------- | -------------------------------- | ------- |
| GET    | `/`             | Checks if the server is running  | 200     |
| GET    | `/api/test-db`  | Tests the database connection    | 200     |
| GET    | `/api/team`     | Gets all saved Pokémon           | 200     |
| POST   | `/api/team`     | Adds a Pokémon to the collection | 201     |
| PUT    | `/api/team/:id` | Updates a nickname and notes     | 200     |
| DELETE | `/api/team/:id` | Deletes a Pokémon                | 200     |

Error responses: `400` invalid input, `404` record not found, `500` server or database error.

### Example requests (Postman)

**POST** `/api/team`, Body: raw, JSON

```json
{
  "pokemon_id": 25,
  "name": "pikachu",
  "nickname": "Sparky",
  "image": "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/25.png",
  "types": ["electric"],
  "height": 0.4,
  "weight": 6,
  "notes": "My favorite"
}
```

**PUT** `/api/team/1`

```json
{ "nickname": "Bolt", "notes": "Updated notes" }
```

**DELETE** `/api/team/1` (no body)

### PokéAPI endpoints used (GET only)

| Purpose        | URL                                                  |
| -------------- | ---------------------------------------------------- |
| Pokémon list   | `https://pokeapi.co/api/v2/pokemon?limit=9&offset=0` |
| Search         | `https://pokeapi.co/api/v2/pokemon/{name or id}`     |
| Filter by type | `https://pokeapi.co/api/v2/type/{type}`              |

## Data Mapping

| App field   | PokéAPI field                                     | Database column | Type        | Required |
| ----------- | ------------------------------------------------- | --------------- | ----------- | -------- |
| ID          | `id`                                              | `pokemon_id`    | integer     | Yes      |
| Name        | `name`                                            | `name`          | text        | Yes      |
| Image       | `sprites.other["official-artwork"].front_default` | `image`         | text (URL)  | No       |
| Types       | `types[].type.name`                               | `types`         | text array  | Yes      |
| Height (m)  | `height` ÷ 10                                     | `height`        | number      | No       |
| Weight (kg) | `weight` ÷ 10                                     | `weight`        | number      | No       |
| Nickname    | entered by the user                               | `nickname`      | text        | Yes      |
| Notes       | entered by the user                               | `notes`         | text        | No       |
| Record ID   | none (generated by the database)                  | `id`            | auto number | Auto     |
| Date added  | none (generated by the database)                  | `created_at`    | timestamp   | Auto     |

## Troubleshooting

| Problem                                  | What to check                                                                                     |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------- |
| "Failed to load your team"               | Is the backend running (`node server.js`)?                                                        |
| `Database connection failed`             | Check the `.env` values and make sure PostgreSQL is running.                                      |
| `relation "pokemon_team" does not exist` | Run the `CREATE TABLE` statement in the right database.                                           |
| No Pokémon appear                        | Check your internet connection (PokéAPI) and the browser console (F12).                           |
| Port 3000 already in use                 | Close the other program, or change `PORT` in `.env` and `BACKEND_API` in `frontend/js/script.js`. |

## Notes

- The PokéAPI is read-only. Create, update, and delete operations go to our own backend and database.
- Each person who runs the project uses their own local database, so saved Pokémon are not shared between computers.
