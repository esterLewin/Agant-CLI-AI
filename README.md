# Agent Tools Project

Authors: (Add your names here)

Tools implemented:
- Calculator (Windows)
- Browser (opens default browser to google)
- Clock (Windows Alarms & Clock)

How to run (Windows):

1. Open a terminal in the project root.
2. Start the server:

```powershell
node server/index.js
```

3. Open the client UI in a browser: http://localhost:3000/

Notes:
- The server executes simple commands using the system shell. On non-Windows OSes the commands in `server/tools.js` must be adapted.
- The `server/prompt.txt` contains the System Prompt used for the Agent (ROLE/TASK/CONTEXT/CONSTRAINTS/FORMAT).
- Optional: to enable OpenAI-powered tool selection, add an `.env` file in `server/` with your OpenAI key:

```
OPENAI_API_KEY=sk-...your key...
```

The server will attempt to use OpenAI to map freeform user input to the best tool; if unavailable it falls back to keyword mapping.
