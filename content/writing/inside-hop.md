---
title: "Inside hop: A Gate, a Keeper, and a Protocol"
date: "2026-12-27"
author: "taohq"
description: "hop looks like a remote shell. The interesting part is what happens when the connection dies, or when the agent is wrong: one session primitive, a gate that decides on the machine, a keeper that outlives the network, and an open protocol."
product: "hop"
---

A remote shell is easy to build. `ssh box 'npm test'` has existed for decades, and it is still the first thing most people reach for when an agent needs a machine. It is also the wrong shape for the job in two specific ways: the work dies with the connection, and the key that starts it is all or nothing.

hop is an attempt to fix those two things without inventing a new network, a new cloud, or a new account. It is one Go binary on each side, and it is built around a single idea: **a session**.

## One primitive

Everything hop runs is a session: a command with input, output on disk, limits, and an end.

- `hop run box "npm test"` is a session that ends with the command.
- `hop start box "npm run build"` is the same session, left in the background.
- `hop agent box claude "fix the tests"` is a session the machine starts from a task.
- `hop exec box -- claude --print ...` is a session whose input and output are the agent's own protocol; hop does not read it.
- `hop terminal box` is a session with a pseudo-terminal.

That is not a naming trick. It means there is one place that starts programs, one that stops them, one that limits them, and one that logs them. A background job, a headless agent, a remote agent and a terminal all get the same rights check, the same log, the same stop button, and the same reconnect behaviour. The alternative — separate code paths for jobs, agents and terminals — is how a tool ends up with a security hole in the one path nobody tested.

A session moves through a small state machine:

```
starting ──> running ──> ended (exit code | stopped | timed out | over a limit)
                │
                └──────> lost  (the machine restarted, or the keeper died)
```

`lost` is deliberate. When the machine reboots, the process really is gone. hop does not pretend a session survived when it did not.

## The gate

On the machine, a **gate** starts for each connection. It checks who is asking, what they were granted and whether the owner approved it, then writes the log.

With SSH, the client's key has a forced command:

```
restrict,command="/usr/local/bin/hop gate --peer 3f2a91cc" ssh-ed25519 AAAA...
```

The key can start the gate and nothing else. There is no shell to fall back to. With `--direct`, `hop serve` takes the place of sshd: TLS 1.3, both sides prove an Ed25519 key from the pairing, and each connection gets a gate of its own. The gate trusts sshd — or `hop serve` — for which key was used, and nothing that the client says.

That last sentence is the security model in one line. The client is on the side of the agent. The agent may have been tricked by a web page or a file. So the gate treats everything the client sends as a request from something that might be hostile, and the rights live on the machine, in a file that only the owner can change. MCP, `hop api` and the SDKs have no message to change them. There is no "approve" call an agent can make for itself.

The grant has four modes:

- `full` on a server or container that exists for agents: everything your user can do, without asking.
- `sandbox` on a machine with other things on it: one shared folder, allowed hosts by name, allowed programs.
- `host` on your own computer: the sandbox, plus single commands outside it that you approve.
- `read-only`: look, and read the shared folder.

Alongside the mode are the smaller decisions: which hosts the sandbox may reach, which agent logins it may use without seeing the key, which folders it may read programs from, and optional limits on sessions, time and output. All of it is checked on the machine, per request.

## The keeper

A **keeper** runs each session. It owns the process, writes its output to disk with a position, and enforces the limits. It lives on without a connection.

There is no daemon. The first design had one — `hopd` — and the keeper per session is better for four reasons:

- Nothing to install. Two commands stay two commands.
- A crash ends one session, not all of them.
- hop can be updated while sessions are running.
- There is no program listening all the time, unless you choose `--direct`. And `hop serve` holds no sessions, so they survive its end too.

The price is honest: nothing starts work by itself after a restart of the machine. A session is then marked `lost`, because the process is gone too.

## Connecting again without losing a byte

This is the part that makes the keeper worth having.

The keeper writes each piece of output to disk **before** it sends it, with a position. A client that comes back says the last position it saw, and the keeper sends the rest. Input has positions too: the keeper says how much it took, and the client sends the rest again. A position is an opaque token, not a byte count; the client may only send back one it was given.

The result is that a harness sees one unbroken process. Close the lid, cross a tunnel, lose Wi-Fi for a minute: the command keeps running on the machine, and when the client returns, the output continues where it stopped. A lost connection is not a lost job.

Two details make this hold up in practice. A `start` carries a random id chosen by the client, so the same `start` sent twice — because the answer was lost — starts one process, not two. And only getting in has a time limit: a pairing code, a handshake, an approval. A paired computer stays paired, and what it starts runs until it is done or somebody stops it. The keeper watches free disk space while it writes and ends a command only before the disk is full.

## The sandbox and the proxy

When the mode is `sandbox`, the command runs inside a boundary the kernel enforces. On Linux that is bubblewrap; on macOS, Seatbelt. When bubblewrap is not installed on Linux, hop falls back to a Go library that builds the walls with namespaces and Landlock, and proves that they hold before it runs anything. It refuses the library's weaker mode — Landlock without namespaces — because a command could then still talk to systemd or Docker over their Unix sockets and start programs outside. The fallback has real limits of its own: no terminals, no `/dev/stdout`, no `/dev/shm`. That is why bubblewrap is still preferred when it is there.

Three pieces are worth calling out:

**Files go through `os.Root`.** An agent can swap a symlink between the check and the open; `os.Root` closes that gap. The shared folder is the only place it can write.

**The network is by name, through a proxy.** A sandbox without network has one way out: a proxy inside the keeper that lets through the hosts the owner named and checks the address behind the name. An allowed name cannot quietly resolve to your home network.

**The model key never enters the sandbox.** The agent gets a token. hop swaps it outside the sandbox, only for the address of the model and only for the requests the agent needs. Claude Code and Codex let you set the base URL, so hop never reads other traffic and no program has to trust a new certificate.

Approvals are scoped tightly: one computer, these arguments, this folder, with or without input and terminal, once, for ten minutes. Every session is logged. Revoking a computer takes its access away and stops what it is running.

## Why the protocol is open

The protocol between a client and a gate is JSON lines: one object per line, UTF-8, base64 for program bytes, unknown fields ignored, one request per connection. It is published with a JSON schema, a conformance kit that checks any gate, and two small example gates in Python and JavaScript.

That matters for two reasons. First, a protocol between your harness and your hardware should not be a single vendor's moat. If another harness wants to control machines without depending on hop's client, or someone wants to write a gate for a different sandbox, they can. Second, the conformance kit turns the rules into checks: a rule without a check is only a wish.

The SDKs follow the same idea from the other side. The TypeScript, Go and Rust SDKs do not reimplement SSH, keys or reconnection. They start `hop api` and speak the same JSON lines. So three languages cannot have three different security holes, and an update of hop fixes all of them.

## Decisions and trade-offs

A few choices are worth stating plainly, because they are where the design could have gone another way:

| Decision | Instead of | Because |
|---|---|---|
| The system's `ssh` first | An SSH library | Its keys, updates and 25 years of attacks |
| Go's TLS 1.3 for `--direct` | WireGuard, own cryptography | It is in Go already, small to use, and well tested |
| A keeper per session | A daemon | Nothing to install, one crash ends one session, updates while running |
| bubblewrap and Seatbelt | Docker | Starts in milliseconds, needs no root and no daemon |
| JSON lines | gRPC, protobuf | One can read it, and every language has it |
| Git for sending a project | rsync, archives | Only sends what changed, knows what to leave out, brings work back as a branch |
| JSON files for state | A database | Small, one writer at a time, and one can read them |
| No relay | A server for hard networks | Tailscale solves it; a relay would be a target, and a bill |

The cost of some of these is real. JSON lines are larger than protobuf. A process per request is not free. A keeper per session means nothing restarts work after a reboot. Those are trades, not oversights.

## Where the walls end

It would be easy to stop there and call it secure. hop's documentation does not.

`full` mode has no walls at all: an agent, or a page that tricked it, can do everything your user can, including reading every key and changing the log. It belongs on a machine or container you could throw away. The sandbox is a kernel boundary, not a defence against a kernel exploit. On macOS, a sandboxed command can read the environment variables of your other programs, and some processes may outlive their command inside the sandbox. There are no memory or process limits yet. A machine that reboots loses the sessions that were running. `--direct` is newer than SSH and should stay at home or on Tailscale; on the open internet, use SSH. And hop is at 0.6.1, pre-1.0, with a changelog that says commands may still change between minor versions.

None of that is buried in a README. It is a page of its own, written as the primary security document. A tool that lets programs which can be tricked work on your computers should tell you exactly what it protects, how, and where that stops.

## The test

The test of good infrastructure is not how many features it has. It is whether you forget it is there.

You pair a machine once. You tell it what agents may do. Then you ask your agent to fix the failing tests on `box`, close the laptop and go do something else. When you come back, the tests ran, the branch is waiting, and `hop fetch --apply` puts the changes in your files. No account was created. No copy of your repository was uploaded to a control plane. The machine doing the work was one you already owned, inside a boundary you can read, and the agent that used it could only do what you allowed there.

hop is at [github.com/TheAlphaOnes/hop](https://github.com/TheAlphaOnes/hop), and there is a page for it [here on the site](/products/hop). The argument for why it exists is in [Your Agent Needs a Machine, Not Another Cloud](/writing/your-agent-needs-a-machine).
