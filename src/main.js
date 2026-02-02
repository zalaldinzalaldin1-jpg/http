import * as http from "node:http";
import fs from "node:fs";
import path from "node:path";

const PORT = 3000;

const dataPath = path.join(process.cwd(), "data", "users.json");

function readUsers() {
  const data = fs.readFileSync(dataPath, "utf-8");
  return JSON.parse(data || "{}");
}

function writeUsers(users) {
  fs.writeFileSync(dataPath, JSON.stringify(users, null, 2));
}
let users = readUsers();

function generateID() {
  return Object.keys(users).length + 1;
}

const server = http.createServer((req, res) => {
  if (req.method === "GET" && req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ message: "OK" }));
    return;
  }
  if (req.method === "GET" && req.url.startsWith("/users/")) {
    const parts = req.url.split("/");
    const id = Number(parts[2]);

    const user = Object.values(users).find((u) => u.id === id);

    if (!user) {
      res.writeHead(404, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "User not found" }));
      return;
    }

    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(user));
    return;
  }

  if (req.url === "/users") {
    if (req.method === "GET") {
      users = readUsers();
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify(users));
      return;
    }
    if (req.method === "POST") {
      let body = "";

      req.on("data", (chunk) => (body += chunk));

      req.on("end", () => {
        try {
          const { username, gender, birthYear } = JSON.parse(body);

          if (!username || !gender || !birthYear) {
            res.writeHead(400, { "Content-Type": "application/json" });
            res.end(
              JSON.stringify({ error: "You need to enter your informations" }),
            );
            return;
          }

          if (username in users) {
            res.writeHead(400, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ error: "User already exists" }));
            return;
          }

          const newUser = {
            id: generateID(),
            username,
            gender,
            birthYear,
          };

          users[username] = newUser;
          writeUsers(users);

          res.writeHead(201, { "Content-Type": "application/json" });
          res.end(JSON.stringify(newUser));
        } catch (err) {
          res.writeHead(400, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ error: err.message }));
        }
      });

      return;
    }

    res.writeHead(405, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Method not allowed" }));
    return;
  }

  if (
    req.url.startsWith("/users/") &&
    (req.method === "PATCH" || req.method === "DELETE")
  ) {
    const parts = req.url.split("/");
    const id = Number(parts[2]);

    const userEntry = Object.entries(users).find(([_, u]) => u.id === id);

    if (!userEntry) {
      res.writeHead(404, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "User not found" }));
      return;
    }

    const [username, user] = userEntry;

    if (req.method === "PATCH") {
      let body = "";

      req.on("data", (chunk) => (body += chunk));

      req.on("end", () => {
        try {
          const updates = JSON.parse(body);

          users[username] = {
            ...user,
            ...updates,
            id: user.id,
          };

          writeUsers(users);

          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify(users[username]));
        } catch (err) {
          res.writeHead(400, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ error: err.message }));
        }
      });

      return;
    }

    if (req.method === "DELETE") {
      delete users[username];
      writeUsers(users);

      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ message: "User deleted" }));
      return;
    }
  }

  res.writeHead(404, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ error: "Not found" }));
});
server.listen(PORT, "127.0.0.1", () => {
  console.log(`Server running on port: ${PORT}`);
});
