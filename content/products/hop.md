---
title: "hop"
tagline: "Give your coding agents a server to work on."
description: "A small, open-source tool that connects Claude Code, Codex or your own harness to any server, container or computer you own. Pair once, decide what agents may do on the machine, and let work carry on when the connection drops."
status: "open-source"
kind: "library"
order: 8
art: "hop"
artAlt: "A pale hare leaping from a laptop toward a server tower, with a dotted arc between them"
platforms: ["Linux", "macOS", "Windows", "Android"]
facts: ["Apache-2.0", "No account, no cloud", "22 release targets"]
links:
  github: "https://github.com/TheAlphaOnes/hop"
  npm: "https://www.npmjs.com/package/hop-machines"
install: "curl -fsSL https://raw.githubusercontent.com/TheAlphaOnes/hop/master/install.sh | sh"
---

**hop gives your coding agents a real machine to work on: your server, your container, or the computer across the room.**

## What it does

Your agent stays where you already run it — Claude Code, Codex, or a harness of your own — and hop lets it run commands, hand off whole tasks, move files and open ports on a machine you own.

- **Pair once.** `hop add root@server` uses your SSH login once to install hop, pair the machines and ask what agents may do there. After that, the two computers connect with their own keys. No account and no cloud in between.
- **Work outlives the connection.** Commands, agents and terminals run in sessions the machine keeps going. Close the lid or lose the network and hop reconnects where it left off, without losing a byte of output.
- **The machine sets the trust.** Choose `full` on a server or container that exists for agents, `sandbox` on a machine with other things on it, `host` to approve commands outside the sandbox one at a time, or `read-only` to only look. Every request is checked on the machine, and every session is logged.
- **Fits the tools you have.** One binary, an MCP server, an agent skill, a command line, a `hop://` git remote, remote processes over stdio for harnesses, and SDKs for TypeScript, Go and Rust. The TypeScript SDK is on npm as `hop-machines`.

<figure>
  <img src="/images/hop/architecture.svg" alt="Your computer runs the harness, agent and hop client. The client talks over SSH or TLS 1.3 to a gate on the machine. The gate starts a keeper per session, which runs a command inside a sandbox and reaches the model through a proxy." width="1200" height="660" loading="lazy">
  <figcaption>Your computer talks to a gate on the machine; a keeper runs each session.</figcaption>
</figure>

## A quick start

Install hop on your computer:

```bash
curl -fsSL https://raw.githubusercontent.com/TheAlphaOnes/hop/master/install.sh | sh
```

Point it at a server and let it set up your agents:

```bash
hop add root@203.0.113.5
hop setup
```

Then ask your agent to run the tests on that machine, or run them yourself:

```bash
hop run box "npm test"
hop agent --here box claude "fix the failing tests"
hop fetch --apply
```

`hop run` waits for a command, `hop start` leaves it in the background, `hop agent` hands Claude Code or Codex a task on a branch of its own, and `hop fetch` brings the work back as a branch or into your files. `hop exec` makes a remote program behave like a local process, so a harness can start agents on a server as it does at home.

<figure>
  <img src="/images/hop/terminal.svg" alt="A terminal session: hop add pairs a server, hop run runs the tests there, hop agent hands Claude a task on a branch, and hop fetch --apply brings the branch back into the local files." width="1200" height="560" loading="lazy">
  <figcaption>The whole loop from one terminal.</figcaption>
</figure>

## Access is decided on the machine

| Mode | What an agent may do | Good for |
|---|---|---|
| `full` | Everything your user can, without asking | Servers and containers for agents |
| `sandbox` | Change one shared folder and reach only the hosts you allow | Machines with other things on them |
| `host` | The same, and ask you to approve one command at a time | Your own computer |
| `read-only` | Look and read the shared folder | Keeping an eye on a machine |

`hop peers` shows who has access, `hop log` shows what they did, and `hop revoke` takes it away and stops what is running. The sandbox uses bubblewrap on Linux and Seatbelt on macOS, and the key for a model stays outside it. With `full`, a tricked agent can do everything you can, so read [where the security ends](https://github.com/TheAlphaOnes/hop/blob/master/docs/security.md#where-it-ends) before using it on a machine that matters.

## Open by design

hop is written in Go under the Apache-2.0 license. It uses the SSH server you already have, or its own TLS 1.3 connection when there is none. The protocol between the client and the machine is [written down](https://github.com/TheAlphaOnes/hop/blob/master/spec/README.md) with a schema and a conformance kit, and there are example gates in Python and JavaScript so other tools can speak it too. No telemetry, no accounts, no server of ours: your computers talk only to each other.

## Where to find it

- **Source and docs**: [github.com/TheAlphaOnes/hop](https://github.com/TheAlphaOnes/hop)
- **Install**: the script above, Homebrew, Scoop, the container image `ghcr.io/thealphaones/hop`, `go install`, or a release file for 22 systems
- **TypeScript SDK**: [`hop-machines` on npm](https://www.npmjs.com/package/hop-machines)
- **The argument behind it**: [Your Agent Needs a Machine, Not Another Cloud](/writing/your-agent-needs-a-machine)
- **How it is built**: [Inside hop: A Gate, a Keeper, and a Protocol](/writing/inside-hop)
