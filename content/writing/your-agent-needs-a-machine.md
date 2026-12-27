---
title: "Your Agent Needs a Machine, Not Another Cloud"
date: "2026-12-27"
author: "taohq"
description: "Cloud sandboxes rent you a computer. SSH gives you one without a policy for the thing using it. hop is the layer in between: pair once, set trust on the machine, and let the work outlive the connection."
product: "hop"
---

A coding agent is only as useful as the machine it can touch. A chat window that cannot run the tests, read the repository, reach the staging server or keep working after you close the laptop is a very confident autocomplete. Once you give an agent a shell on a real machine, it becomes something else: a thing that does the work while you do something else.

That raises a practical question nobody has answered well. Where should that machine be?

## Renting the computer

The easy answer is a hosted sandbox. Sign up, pick a template, and a capable machine appears in someone else's data centre. It is genuinely convenient, and for a weekend experiment it is hard to argue with.

But look at what you gave up to get it. You created another account. You copied your repository, your dependencies and probably a secret or two into a boundary you do not control. You accepted a time limit, a usage meter and a network path through a vendor. And you did all of that to run a command on a computer you could have owned.

Most of us already have the machine. It is the VPS that runs the staging site. The mini PC in the cupboard. The desktop under the desk. The container on a homelab box. These are the places where the repository already lives, where the deploy keys already are, where the CPU is already paid for. Handing an agent a remote computer is not a new idea that needs a new cloud. It is a plumbing problem, and the plumbing has been missing.

## SSH is almost enough

The obvious tool is already on the machine. SSH has connected computers for decades, and hop uses it wherever it exists. But SSH was designed for a person at a terminal, and an agent is not a person at a terminal.

Three things break.

**A key is all or nothing.** If an agent can log in, it can do everything your user can do. Restricting a key to a single command, deciding which folders it may read, limiting which hosts it can reach — that is real sysadmin work, done by hand, per machine. Most people do not do it, and the ones who do eventually get it slightly wrong. An agent is a program that can be talked into things by a web page or a file. Its permissions should not depend on a config file nobody wants to maintain.

**The session dies with the connection.** `ssh box 'npm test'` is a child of your terminal. Close the lid, cross a tunnel, get on a train, and the process is gone or the output is lost. People reach for tmux, and tmux is good, but a harness does not want to scrape a pane. It wants a process it can talk to, reconnect to and trust not to drop half a line.

**Agents do not speak SSH.** Coding harnesses start processes over standard input and output. They use MCP for tools, git for moving code, JSON for everything. Making an agent remote means teaching each harness a new trick, usually badly.

None of these is a reason to abandon SSH. Each one is a missing layer above it.

## What is actually missing

Look at the tools around the problem. Tailscale gives you reach — it puts your machines on one network, and hop works happily over it. MCP gives agents tools. Git moves code. CI runs batch work. Cloud sandboxes give isolation, at the price of ownership.

What none of them gives you is a small, boring layer between a harness and a machine that answers three questions at once:

- How do these two computers know and trust each other without an account?
- What is this agent allowed to do on that machine, and who decides?
- What happens to the work when the connection goes away?

That layer is [hop](/products/hop).

<figure>
  <img src="/images/hop/architecture.svg" alt="Your computer runs the harness, agent and hop client. The client talks over SSH or TLS 1.3 to a gate on the machine. The gate starts a keeper per session, which runs a command inside a sandbox and reaches the model through a proxy." width="1200" height="660" loading="lazy">
  <figcaption>One binary on each side: a client on your computer, a gate and a keeper on the machine.</figcaption>
</figure>

## A gate, a keeper, and no cloud in the middle

hop is one Go binary. It runs on your computer and on the machine you want to use. The two pair once with a short-lived code: a connection is established, keys are pinned, and after that they talk directly — through the SSH server you already run, or over TLS 1.3 if you would rather not expose one. There is no account, no relay, no server of ours and no telemetry. The only thing that ever contacts the internet is the installer and the updater fetching a release from GitHub.

The architecture is deliberately unexciting. On the machine, a **gate** starts for each connection. It checks who is asking, what they were granted and whether the owner approved it, then writes the log. A **keeper** runs each session: it owns the process, writes its output to disk with a position, and enforces the limits. Nothing runs as a daemon waiting to be compromised; a crash ends one session, not the machine, and hop can be updated while other sessions are still running.

That keeper is what makes the durability real. Output is written before it is sent. When the client comes back, it says where it last was, and the keeper sends the rest. Input has positions too, so a harness sees one unbroken process instead of a corpse and a retry. A job keeps running until it is done; an attached session stays alive on the machine without a client, waiting for you or another computer to pick it up. When the machine itself reboots, the session is marked lost, because the process really is gone. hop does not pretend otherwise.

And because all of that lives behind a small protocol, it plugs into the tools people already use. There is an MCP server and an agent skill, so Claude Code, Codex, Cursor and the rest can call it. There is `hop exec`, which makes a remote program behave like a local one, so a harness does not need to know it is remote at all. There is a `hop://` git remote, a real terminal that survives closing the window, port forwarding, and SDKs for TypeScript, Go and Rust. Our own harness, KrakenCode, is one of the things this was built for.

<figure>
  <img src="/images/hop/terminal.svg" alt="A terminal session: hop add pairs a server, hop run runs the tests there, hop agent hands Claude a task on a branch, and hop fetch --apply brings the branch back into the local files." width="1200" height="560" loading="lazy">
  <figcaption>Pair once, run a command, hand an agent a task, and bring its branch back.</figcaption>
</figure>

## The machine decides

The most important sentence in hop's documentation is short: the machine decides what is allowed, not the computer that asks.

That is not a small detail of implementation. Most agent security today is a negotiation with the model. You write instructions, you ask it not to touch things, you hope the system prompt holds. hop moves the decision to the only place that can enforce it. A paired computer gets a grant on the machine itself, with one of four modes:

- **`full`** on a server or container that exists for agents: do everything your user can, without asking.
- **`sandbox`** on a machine with other things on it: change one shared folder, reach only the hosts you named, read only the programs you allowed.
- **`host`** on your own computer: the same sandbox, with single commands outside it approved by you.
- **`read-only`**: look, and read the shared folder.

<figure>
  <img src="/images/hop/modes.svg" alt="A comparison of full, sandbox, host and read-only modes: what each may change, which hosts it can reach, whether it asks the owner first, and what each is good for." width="1200" height="420" loading="lazy">
  <figcaption>Four modes, decided on the machine and enforced there.</figcaption>
</figure>

The sandbox is bubblewrap on Linux and Seatbelt on macOS, with hop checking that the walls actually hold on the version of the system it is running on. Network access is by hostname through a proxy that checks the address behind the name, so an allowed name cannot quietly lead to your home network. The key for the model never enters the sandbox: the agent gets a token, and hop swaps it outside, only for the address of the model and only for the requests the agent needs. Approvals are scoped to one command, these arguments, this folder and ten minutes. Every session is logged. Revoking a computer takes its access away and stops what it is running.

Notice what is absent from that list: no prompt, no model agreement, no trust me. The agent cannot ask its way out. Grants, approvals, modes and revocations belong to the owner on the machine, and neither the SDKs nor the MCP server can change them.

## Where the walls end

It would be easy to stop there and call it secure. We would rather not, and hop's documentation does not.

`full` mode has no walls at all. An agent — or a page that tricked it — can do everything your user can: read every key, change the log, stay after you revoke it. It belongs on a machine or container you could throw away. The sandbox is a boundary for the kernel to enforce, not a defence against a kernel exploit. On macOS it cannot stop a determined process from reading the environment variables of your other programs, and some processes may outlive their command inside the sandbox. A command you approve in `host` mode runs with all your rights. The shared folder is not safe to run things from outside hop. `--direct` is newer than SSH and should stay at home or on Tailscale; on the open internet, use SSH. There are no memory or process limits yet. A machine that reboots loses the sessions that were running. And hop is at 0.6.1, pre-1.0, with a changelog that says commands may still change between minor versions.

None of that is a disclaimer buried in a README. It is a [page of its own](https://github.com/TheAlphaOnes/hop/blob/master/docs/security.md#where-it-ends), written as the primary security document. We think that is the right way round. A tool that lets programs which can be tricked work on your computers should tell you exactly what it protects, how, and where that stops. Trust starts with knowing where the edge is, and the edge of an agent tool is not a place to be vague.

## Why the protocol is open

MCP standardised how agents reach tools. SSH standardised how computers reach each other. The part in the middle — what an agent may do on a machine, and work that survives a dropped connection — had no common language.

hop is Apache-2.0, and the protocol between a client and a gate is [published](https://github.com/TheAlphaOnes/hop/blob/master/spec/README.md) with a JSON schema, a conformance kit, and two small example gates in Python and JavaScript. JavaScript and Go SDKs and Rust client already speak the same wire format. If another harness wants to control machines without depending on hop's client, or someone wants to write a gate for a different sandbox, they can. A protocol between your harness and your hardware should not be a single vendor's moat.

That is especially true for infrastructure. If an agent can run your builds and reach your servers, the layer that decides how is not a feature you want to re-learn every time you change tools. It should be inspectable, replaceable, and small enough to read on a quiet afternoon.

## What we want from it

The test of good infrastructure is not how many features it has. It is whether you forget it is there. You pair a machine once. You tell it what agents may do. Then you ask your agent to fix the failing tests on `box`, close the laptop and go do something else. When you come back, the tests ran, the branch is waiting, and `hop fetch --apply` puts the changes in your files.

No account was created. No copy of your repository was uploaded to a control plane. The machine doing the work was one you already owned, inside a boundary you can actually read, and the agent that used it could only do what you allowed there. That is a calmer, more durable arrangement than renting a stranger's computer and hoping the terms stay friendly.

Hop is at [github.com/TheAlphaOnes/hop](https://github.com/TheAlphaOnes/hop), and there is a page for it [here on the site](/products/hop). Pair a machine you already have and let your agent get to work.
