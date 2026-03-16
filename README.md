# 🔥💧 Fireboy & Watergirl — Online Multiplayer Mod

Play Fireboy & Watergirl online with a friend in real-time!

## Setup & Run

### 1. Install dependencies
Open a terminal in this folder and run:
```
npm install
```

### 2. Start the server
```
npm start
```

### 3. Open the game
Go to: http://localhost:3000

### 4. Play with a friend!
- Player 1 picks a role and enters a room code (e.g. **LAVA42**)
- Share that code with Player 2
- Player 2 picks the other role and enters the same code
- Game starts automatically when both players are in!

---

## Controls

| Player    | Move Left | Move Right | Jump |
|-----------|-----------|------------|------|
| 🔥 Fireboy  | ← Arrow   | → Arrow    | ↑ Arrow |
| 💧 Watergirl | A        | D          | W    |

---

## Rules
- 🔥 Fireboy dies in **water** and **green poison**
- 💧 Watergirl dies in **lava** and **green poison**
- Collect all gems of your color to unlock the door
- Both players must reach their doors to complete the level

---

## Deploy Online (Free)
To play with friends over the internet, deploy to **Railway**:
1. Go to https://railway.app
2. Create new project → Deploy from GitHub
3. Upload this folder
4. Done! Share the Railway URL with your friend

---

Made with ❤️ using Node.js + Socket.io
