---
title: "KrakenCode"
tagline: "Build software that you know and trust."
description: "One harness to design your system, let agents build it, and stay in control all the way. Claude, Codex and any ACP agent in one window, with drawings, changes, worktrees and a terminal on Ghostty's engine."
status: "live"
kind: "app"
order: 9
art: "kraken"
artAlt: "A kraken wrapped around a window with a chat bubble and a small diagram, with sparkles around it"
platforms: ["macOS", "Windows", "Linux"]
facts: ["Source-available", "Tauri 2 · Rust · Vue", "Claude, Codex and ACP agents"]
links:
  github: "https://github.com/TheAlphaOnes/kraken"
---

**KrakenCode is one harness to design your system, let agents build it, and stay in control all the way.**

## Why

You know how it goes. You start a project, pick a starter kit, open an agent, and pour in every idea you have: the clear ones, the unclear ones, the ones you have not thought about yet. It piles up. The app works. Everything seems fine.

But if you care about your craft, there is a quiet fear underneath: **you don't know the system you just built.**

Writing code is now cheap, easy and fast. Design, architecture and security are the expensive part, and a better prompt does not pay for them. What is missing is the foundation: a system that you know, and can trust because you know it.

<figure>
  <img src="/images/kraken/loop.svg" alt="The loop: design, build, know. Design it with the graph, scratchpad and context you choose; build it with the agents you already use, worktrees and one toolbox; know it through changes, Git and GitHub, trust and permissions." width="1200" height="400" loading="lazy">
  <figcaption>Design it, build it, know it. Then the next change starts from what you understood.</figcaption>
</figure>

## How it works

**1. Design.** Work out the system first, in the same place where it will be built. Draw it, write it down, question it, and let agents help you think.

**2. Build.** Hand the design to the agents. They take over the implementation and bring to life the system that you decided on.

**3. Know.** See what changed, line by line. Comment on it, send it back, or commit it. What you ship is what you understood.

<figure>
  <img src="/images/kraken/chat.png" alt="KrakenCode: a chat with an agent, sessions on the left, the scratchpad on the right" width="1440" height="900" loading="lazy">
  <figcaption>A chat with an agent, with the sessions on the left and the scratchpad on the right.</figcaption>
</figure>

## What you get

### Design it

- **Graph.** Draw your architecture next to your code. Drawings are files in your project, so agents can read them and change them, and you can commit them.
- **Scratchpad.** Notes for each project, always beside the chat.
- **Context that you choose.** Bring files, drawings and issues into a message with `@`, and skills with `$`.

<figure>
  <img src="/images/kraken/graph.png" alt="The Graph view: an architecture drawing next to the code" width="1440" height="900" loading="lazy">
  <figcaption>The Graph view: an architecture drawing next to the code.</figcaption>
</figure>

### Build it

- **The agents you already use.** Claude, Codex, OpenCode, Antigravity, Cursor, Grok Build and Sarvam Code, in one window. Or add any agent that speaks the [Agent Client Protocol](https://agentclientprotocol.com).
- **Agents that work together.** One agent can give work to another. Every subagent has a conversation of its own that you can open, stop or continue.
- **Worktrees.** Give a chat its own copy of the project, so that parallel work never collides.
- **Steer while it runs.** Correct Claude, Codex or Antigravity in the middle of a reply. For the others, your message waits its turn.
- **One toolbox.** Set up MCP servers once for all agents, and add skills to a project from a searchable catalog.

<figure>
  <img src="/images/kraken/editor.png" alt="The Editor view: a file open with the project tree in the right sidebar" width="1440" height="900" loading="lazy">
  <figcaption>The Editor view: a file open with the project tree in the right sidebar.</figcaption>
</figure>

### Know it

- **Changes.** Review each diff, comment on a line, and commit or discard only the parts you choose.
- **Git and GitHub.** Commits, conflicts, pull requests, checks and issues, without leaving the app. It never pushes by force.
- **Permissions.** Each chat has its own mode, which decides what its agent may do without asking you.
- **Trust.** No agent starts in a folder before you say that you trust it.
- **Usage.** Tokens per day, agent and model, and how close you are to the limits of your plan.

<figure>
  <img src="/images/kraken/changes.png" alt="The Changes view: a diff with line comments and a commit box" width="1440" height="900" loading="lazy">
  <figcaption>The Changes view: a diff with line comments and a commit box.</figcaption>
</figure>

### And the rest of your desk

An editor with tabs and search. A fast terminal on Ghostty's engine, where you can also watch what agents run in the background. A web view with separate profiles. A browser that agents can use to test what they build, while you watch. Themes, including your own.

<figure>
  <img src="/images/kraken/terminal.png" alt="The Terminal view: a shell running tests and a build" width="1440" height="900" loading="lazy">
  <figcaption>The Terminal view: a shell running tests and a build.</figcaption>
</figure>

## Yours stays yours

- KrakenCode runs the agent programs on your computer, with your own login. **It never sees or stores that login.**
- The keys of your MCP servers are kept in the keychain of your system, never in a file.
- Chats and notes are plain files in your project's `.kraken` folder, and Git ignores them by default.

## Run it

You need [Node.js](https://nodejs.org), [pnpm](https://pnpm.io), [Rust](https://rustup.rs), the [Tauri prerequisites](https://tauri.app/start/prerequisites/) for your system, and at least one agent installed.

**1. Build the terminal engine**, once per machine.

- Mac with Apple silicon: run `scripts/build-ghostty-vt.sh`. It brings its own Zig.
- Windows, Linux and Intel Macs: put [Zig 0.15.2](https://ziglang.org/download/) in your `PATH`. Cargo then builds the engine by itself.

**2. Start the app.**

```bash
pnpm install
pnpm tauri dev
```

To build the app for your own use, run `pnpm tauri build`.

## Under the hood

Tauri 2 and Rust run the agents, the terminal, Git and the files. Vue 3.5 and TypeScript draw the app.

<figure>
  <img src="/images/kraken/architecture.svg" alt="KrakenCode architecture: the Vue window, the Tauri and Rust core, and what runs on your machine" width="1200" height="820" loading="lazy">
  <figcaption>One harness, three layers: the window talks to Rust, and Rust runs the programs on your machine.</figcaption>
</figure>

## Where to find it

- **Source and releases**: [github.com/TheAlphaOnes/kraken](https://github.com/TheAlphaOnes/kraken)
- **License**: source-available. You may read, fork and change the code for your own use, and contribute back. You may not sell it, repackage it, publish builds of it or use it commercially without written permission.
