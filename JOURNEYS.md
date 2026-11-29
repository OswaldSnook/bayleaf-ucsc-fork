# BayLeaf platform journeys

*Internal design document. Auditors are welcome to read it; it is written for the
operator and the operator's agents. Draft, 2026-11-28.*

This is the world the journeys happen in. Product story maps (such as
[pouch/JOURNEYS.md](pouch/JOURNEYS.md)) describe what one surface does for one
visit; this document describes who lives on campus, what they want, what changes
in them as they use AI, and which surfaces carry them there. Its job is to anchor
test suites in people's needs rather than in the accidental details of early
prototypes: a test that cites a story here should survive a rewrite of the
surface it runs against.

Four layers, each generative for the next:

1. **World:** the situation BayLeaf exists in, and its power relations.
2. **Factions:** groups with shared interests, leverage and stances. Personas are
   drawn from factions; they are not invented one by one.
3. **Literacy:** the change in people (and agents) that use produces. This is the
   dimension BayLeaf is actually trying to move; the surfaces are means.
4. **Terrain:** the surfaces, their borders and the passages between them.

Then a cast of seed personas, a platform backbone with permanent story slugs, the nesting
rule for product maps, and rules for deriving tests.

Disciplines in play: participatory design and HCI (personas, story maps),
curriculum design (literacy progressions), political economy and STS (factions,
leverage), software testing (deriving suites from stories), and agent experience
(AX) for the agents who are also inhabitants.

## 1. World

UC Santa Cruz in the mid-2020s. Generative AI arrived as consequential but normal
technology, sold to universities mostly as seat licenses and integrated assistants
by a few firms whose terms (retention, training, pricing, roadmap) the campus does
not set. Faculty, students and staff use those products individually, often on
personal accounts, with uneven understanding of where their data goes. Campus
governance (ITS, the Academic Senate, privacy and accessibility offices, UCOP
procurement) moves slowly and reasonably fears both adoption and refusal.

BayLeaf is a faculty-operated counterplatform inside that situation: one situated
response among others (critique, organizing, policy, refusal), which makes
alternative terms concrete. Those terms, which every journey should respect:

- **ZDR everywhere, ZOA where possible.** Inference retains nothing; the API carries
  no standing operator access to content; Sealed carries only ciphertext. Chat
  stores history by design and says so.
- **Open weights preferred, proprietary bounded.** The API lane is open-weight only.
- **Sufficiency, not scale.** Allowances and rate limits are features: they make
  cost (financial and ecological) legible.
- **Revisable and answerable.** Users can see the source, request changes, and
  organize (BLUGs). The operator reads issues.
- **Leaving is a journey, not churn.** Moving to one's own models, another
  platform, or informed refusal counts as success if it is chosen knowingly.

The world's standing tensions, which journeys should surface rather than resolve
by fiat: capability vs. privacy; convenience vs. legibility; individual
productivity vs. collective bargaining power; the operator's privileged position
vs. the platform's claims about operator access; a bus factor of one.

## 2. Factions

A faction is a group whose members share interests, fears, leverage and a stance
toward AI and toward BayLeaf. Members differ in literacy; factions differ in
power. Most real people belong to more than one.

| Faction | Wants | Fears | Holds (leverage) | Stance toward BayLeaf |
|---|---|---|---|---|
| **Students** (undergrad and grad) | help that fits their work and budget; to not be accused | integrity charges, surveillance, being left behind, cost | numbers, tuition politics, word of mouth | enthusiasts to refusers; most never hear of it |
| **Instructors** (faculty, lecturers, TAs) | course-fit tools, integrity they can explain, less clerical work | deskilling students, extra labor, policy whiplash | syllabus authority, course groups, Senate voice | curious to hostile; TAs carry the labor |
| **Researchers** | analysis help under IRB, consent and data-class rules | data leaving the protocol, irreproducibility | grants, data, protocols | want guarantees they can cite |
| **Staff** | relief from repetitive work, clear permission | violating policy unknowingly, job loss | operational knowledge, unions | cautious; often the most practical users |
| **Campus governance** (ITS/CISO, privacy, accessibility, Senate, UCOP procurement) | defensible risk, accessibility, procurement compliance | breach, liability, precedent | review, approval, contracts, shutdown | reviewed and permitted, not adopted |
| **Organized critics** (labor, environmental, abolitionist, disability-justice and refusal positions) | accountability, refusal as a legitimate choice, material limits | normalization, extraction, enclosure of teaching labor | collective action, public argument | some see a useful counterexample, some see co-optation |
| **Vendors** (frontier labs, integrated-suite sellers) | seats, data, lock-in, mindshare | open alternatives eligible for procurement | money, defaults, bundling | rival frame; BayLeaf exists partly to keep alternatives eligible |
| **Upstream providers** (OpenRouter, Tinfoil, Daytona, Cloudflare, Tavily, DigitalOcean) | paying customers | abuse, cost overruns | terms of service, uptime, price | dependencies; each a trust boundary (politics/DEPENDENCIES.md) |
| **Peer builders** (other campuses, open-source projects) | reusable patterns, shared fixes | duplicated effort | code, comparison (politics/LANDSCAPE.md) | allies and reference points |
| **Operator and contributors** (Adam, collaborators, future maintainers) | a platform that outlives its founder | bus factor, burnout, misrepresentation | deploy rights, which is exactly the power the ZOA posture constrains | builders |
| **Agents** (models inside Chat, Pouch, OpenChamber, the sandbox, cloud agents) | clear context, recoverable errors, legible tools | ambiguity, silent failure, token waste | the actions they take on people's behalf | inhabitants; judged by AX |

Rules for using factions:

- Every persona names one primary faction. Stories that only make sense for one
  faction say so.
- Governance, critics and auditors are users, not obstacles: their journeys
  (verify a claim, find the retention policy, refuse) get story IDs too.
- When a story helps one faction at another's expense, name the trade in the story.

## 3. Literacy (the magic)

The surfaces are physical; what they do to people is mostly cognitive and social.
Literacy here is several dimensions that grow separately, not one ladder.

| Dimension | Asks | Early | Later |
|---|---|---|---|
| **L-use** Operational | Can I get useful work out of it? | asks one-shot questions | decomposes tasks, iterates, delegates |
| **L-judge** Epistemic | When should I believe it? | trusts fluent text | verifies against sources, recognizes failure shapes, knows when not to use it |
| **L-data** Privacy and trust | Where does what I type go, and who can see it? | does not ask | places data by class (P1–P3) on the right surface; reads ZDR vs. ZOA vs. stored history correctly |
| **L-env** Context and environment | What shapes the agent's behavior? | default prompt only | writes system prompts, AGENTS.md, skills; picks files, tools and sandboxes deliberately |
| **L-infra** Infrastructural and political | Who runs this, at what cost, on whose terms? | it is "the AI" | names providers, models, costs, dependencies and power; compares vendors and counterplatforms |
| **L-commons** Communal and pedagogical | Can I help others and change the platform? | solitary use | teaches, runs or joins a BLUG, files grounded requests, contributes skills or use cases |

Stages, applied per dimension (a person can be a Shaper in L-env and a
Newcomer in L-data):

1. **Newcomer:** has heard of it, or not; no working model of it.
2. **User:** gets results on one surface with defaults.
3. **Practitioner:** chooses among surfaces, models and tools for reasons.
4. **Shaper:** changes the environment: prompts, skills, project folders, keys.
5. **Steward:** leads themselves and others; organizes, teaches, builds for others,
   or argues for and practices refusal.

Rules of the magic:

- **Informed refusal is a Steward outcome**, not a failed journey. A journey that
  ends with "I understand this well enough to decline it here, and I can explain
  why to my students" is complete.
- **Literacy is mostly not testable by automation.** Stories that claim to move a
  dimension are marked **obs** (needs observation of people: playtests, BLUG
  notes, interviews) unless the surface property behind them can be checked.
- **Surfaces should teach at their borders.** The moment someone crosses a border
  (enabling a toolkit, issuing a key, approving an egress) is where the platform
  owes them a true, short explanation. These moments are testable.
- **Agents have literacy too.** For an agent, L-env is knowing its tools and
  namespace, L-data is knowing what leaves the pouch, L-judge is recovering from
  errors. AX playtests measure it.

## 4. Terrain

Surfaces, with who can reach them, which trust root they sit under, what they
store, and which literacy they demand or teach.

| Surface | Reach | Trust root | Stores content? | Demands | Teaches |
|---|---|---|---|---|---|
| **Landing** bayleaf.dev, blog, markdown docs | anyone | none | no | nothing | L-infra, L-data (claims) |
| **Chat** chat.bayleaf.dev | campus accounts (CILogon) | BayLeaf (operator can read history) | yes, history | L-use | L-use, L-data at toolkit toggles |
| **Chat toolkits** web, Code Sandbox, Google Workspace, course groups | per message or by group | BayLeaf plus the tool's provider | varies | L-use | L-data (opt-in per message), L-env |
| **API** api.bayleaf.dev, Campus Pass, keys | campus network keyless; off-campus with a key | BayLeaf, no standing access | no | L-env, L-infra | L-infra (models, allowances) |
| **API Sealed** | same | attested Tinfoil enclave | no; ciphertext only | L-data | L-data (attestation) |
| **Desktop** OpenChamber/OpenCode on the API | own computer | the user's machine plus BayLeaf | local files only | L-env | L-env (AGENTS.md, skills, git) |
| **Sandbox** sandbox.bayleaf.dev, Daytona VMs | key holders | BayLeaf plus Daytona | yes, files | L-env | L-use, L-env |
| **Pouch** pouch.bayleaf.dev | anyone; Sealed via Campus Pass or key | browser, BayLeaf Sealed, or localhost | in the browser only | L-use | L-data (egress approvals, trust roots) |
| **Inboxes** | campus owners via the API | BayLeaf | yes, received mail and webhooks | L-env | L-env (workflows that run while you are away) |
| **Rooms** | owners via the API; participants by link | BayLeaf | yes, room logs | L-env | L-commons (building for others) |
| **Direct integrations** Canvas, Google Workspace from a local agent | own credentials | the user's machine and the campus service | no BayLeaf copy | L-env, L-data | L-data (credential scope) |
| **Status, telemetry status, source** | anyone | none | aggregate only | L-infra | L-infra (verifying claims) |
| **Commons** GitHub issues, BLUGs, support email | anyone | none | public issues | L-commons | L-commons |
| **Off-map** vendor chatbots, Canvas built-ins, personal accounts | everyone | vendors | yes | nothing | what BayLeaf is compared against |

Borders (where a crossing is a story, and the platform owes an explanation):
on/off the campus network; signed out/in; keyless/keyed; history-storing (Chat)
vs. non-storing (API); in the pouch vs. leaving it (egress); plaintext vs. Sealed;
BayLeaf's machines vs. the user's machine; private vs. shared (Rooms links,
Inboxes addresses); BayLeaf vs. off-map.

Passages (handoffs between surfaces that journeys rely on): landing → Chat;
Chat → API key; Chat Code Sandbox → API sandbox; Chat → desktop (GETTING-STARTED);
desktop → Inboxes and Rooms; any surface → commons; any surface → leaving.

## 5. Seed cast

Personas are generated as **faction × literacy profile × home terrain × situation**
(device, time, data class, network). This seed cast is for coverage, not
completeness; add personas by the same recipe. Product maps keep their own,
more specific personas and map them here (section 7).

| Persona | Faction | Literacy profile (notable) | Home terrain | Situation |
|---|---|---|---|---|
| **First-year** | Students | Newcomer across the board; uses a vendor app on a phone | off-map, then Chat | phone, between classes, worried about integrity rules |
| **Lab** | Students | User in L-use, Newcomer in L-data | Pouch, Chat | borrowed computer, 40 minutes, leave nothing behind |
| **Skeptic** | Instructors | Practitioner in L-judge and L-infra, Newcomer in L-use | landing, commons | wants to decide a course policy, not to adopt |
| **Course builder** | Instructors | Practitioner in L-use, rising in L-env | Chat course groups, Canvas | setting up AI for a class this quarter |
| **TA** | Instructors | User to Practitioner | Chat, desktop | grading load, front line of student questions |
| **Interviewer** | Researchers | Practitioner in L-data (IRB), User in L-use | Pouch, desktop | recordings under a consent protocol |
| **Grad builder** | Students / Researchers | Shaper in L-env | API, desktop, sandbox | writing a research tool on open weights, needs reproducibility |
| **Analyst** | Staff | User in L-use, cautious in L-data | Chat, Pouch | messy exports, recurring report, unclear permission |
| **Reviewer** | Governance | Steward in L-data and L-infra, little L-use | landing, source, status | verifying a security, privacy or accessibility claim |
| **Organizer** | Critics | Steward in L-infra and L-commons | commons, landing | assessing whether to engage, refuse, or demand terms |
| **Peer builder** | Peer builders | Steward in L-infra, Shaper in L-env | source, API | another campus deciding what to copy |
| **Successor** | Operator and contributors | Shaper in L-env, Newcomer to this codebase | repo, ops playbooks | inheriting BayLeaf when the founder steps back |
| **Agent** | Agents | varies by model size, down to on-device small models | every surface | context window, tools, and errors are its whole world |

## 6. Platform backbone

One person's arc across months, not one visit. Status markers follow the Pouch
convention: **ok** (built and tested), **?** (built, untested against this story),
**gap** (missing), plus **obs** (literacy outcome, needs observation of people).
Statuses below are first-pass readings of the documentation, not an audit; the
first job of a test-derivation pass is to correct them.

`Hear → Arrive → Trust → First win → Deepen → Cross borders → Shape → Build for others → Lead → Move beyond`

The arc is a tendency, not a track. Stages can co-occur and recur: an instructor
who decides on an AI-free course and writes a policy explaining why is in Lead
and Move beyond at once. Each story is filed under its primary stage and lists
any others as `also:`.

**Story identifiers.** Each story has a semantic slug (`offcampus-way-in`), unique
within this file and cited from elsewhere as `journey:<slug>` (product maps use
their own prefix, as in `pouch:D10`). The slug names the need, never the stage,
persona or surface, so a story can move between stages, gain personas or change
surfaces without being renamed. Slugs are permanent: if a story's meaning
changes, retire it (strike it through, with a note pointing to its replacement)
and mint a new slug; never reuse one. Every cited slug must exist here, which a
lint can check.

### Hear
- **hear-by-name** ?: a First-year hears about BayLeaf from a syllabus, TA or friend and can find it by name. (landing, search)
- **what-it-is-and-isnt** ?: a Skeptic finds in one page what BayLeaf is, who runs it, what it stores and does not, and what it is not (not ITS-adopted, not a vendor). (landing, README)
- **politics-stated-plainly** gap: an Organizer finds BayLeaf's political position and its unresolved tensions stated plainly, not as marketing. (politics/POSITION.md exists; linkage from landing unaudited)
- **heard-from-peers** obs: people hear of BayLeaf through BLUGs and colleagues, not only through the operator. also: Lead

### Arrive
- **oncampus-no-setup** ?: on the campus network, a First-year gets a useful answer without creating anything (Chat sign-in, or Campus Pass on the API and Pouch).
- **offcampus-way-in** ?: off campus, the reason something is unavailable is clear, and so is the way in.
- **borrowed-computer-no-trace** ?: a Lab persona on a borrowed computer can work and leave nothing behind. (pouch:L3) also: Move beyond
- **arrive-on-phone** ?: arrival works on a phone. (pouch Phone persona; Chat mobile unaudited)
- **arrive-accessibly** ?: arrival is accessible: keyboard, screen reader, contrast, reflow. (politics/VPAT-*.md)

### Trust
- **storage-stated-truly** ?: on every surface, a user can find what is stored, for how long, and who can read it, in words matching the actual system. (PRIVACY.md, RETENTION.md files)
- **history-difference-in-context** ?: the Chat/API difference in stored history is stated where it matters, not only in the privacy notice. also: Cross borders
- **claims-independently-verifiable** ?: a Reviewer can verify the strongest claims independently: open-weight enforcement, Sealed ciphertext, no content logging, status history. (pouch:T1–T3 for Sealed)
- **operator-capability-legible** gap: a Reviewer can verify what the operator *could* do, not only what the operator says it does (deploy rights vs. ZOA posture).
- **can-say-where-prompt-went** obs: L-data: users can say, in their own words, where their prompt went.

### First win
- **first-class-task** ?: a First-year finishes a real task for a class in one sitting with the Basic model.
- **export-to-checked-result** ?: an Analyst turns an export into a checked result without uploading raw data elsewhere. (pouch:D19)
- **canvas-rescue** ?: a Course builder rescues a real Canvas problem. (USE-CASES.md)
- **first-win-teaches-a-limit** obs: the first win teaches one true thing about limits (a wrong answer caught, an allowance seen).

### Deepen
- **toolkit-tradeoff-at-toggle** ?: enabling a toolkit (web, sandbox, Workspace) explains, at that moment, what it trades for capability. (GETTING-STARTED "Privacy and Capability") also: Cross borders
- **personal-system-prompt** ?: a user writes a personal system prompt and sees it change behavior. also: Shape
- **allowance-visible** ?: a user can see their allowance and what running out means, on every metered surface. (pouch:A6; Chat rate limit wording unaudited)
- **model-choice-for-reasons** ?: a user can pick a model for a reason and find out what that model is and who serves it.
- **verify-before-relying** obs: L-judge: users verify before relying, and report doing so.

### Cross borders
- **issue-and-revoke-key** ?: Chat → API: a user issues a key, understands what it grants and how to revoke it.
- **chat-to-desktop** ?: Chat → desktop: a user installs OpenChamber, points it at the API, and opens a project folder. (GETTING-STARTED "Desktop Apps")
- **choose-sealed-knowingly** ?: plaintext → Sealed: a user chooses Sealed for sensitive work and can tell they did.
- **egress-approved-and-recorded** ?: in → out of the pouch: every egress is approved, and the transcript records what left. (pouch:D10)
- **direct-integration-own-credentials** ?: a local agent reaches Canvas or Google Workspace directly with the user's own credentials and no BayLeaf copy. (DIRECT-INTEGRATIONS.md)
- **borders-named-consistently** gap: at each crossing, the surface names the border it is crossing in shared terms (one vocabulary across surfaces, as pouch/LANGUAGE.md does for Pouch).

### Shape
- **steer-with-agents-md** ?: a Grad builder writes AGENTS.md and skills that steer an agent, and keeps the project in git. (GETTING-STARTED)
- **course-fit-without-operator** ?: a Course builder configures a course-fit model or group without operator labor per course. (chat/ Brace3; retired Courses prototype) also: Build for others
- **agent-that-teaches** ?: a desktop user sets up an agent to help them learn rather than do the work for them. (GETTING-STARTED "Set Up Your Agent to Help You Learn")
- **work-while-away** ?: work continues while the user is away: an Inbox receives a callback or email and is checked later.
- **explain-agent-behavior** obs: L-env: users explain why their agent behaves as it does.

### Build for others
- **class-activity-by-link** ?: a TA builds a small static class activity with shared state on Rooms, and students join by link. (rooms/)
- **shared-skill-works-unchanged** ?: a Shaper shares a skill or project folder that works for a colleague unchanged.
- **rerunnable-open-weight-tool** ?: a Grad builder publishes a tool on open weights that others can rerun at known cost.
- **participant-exposure-known** gap: a builder can tell, before sharing, what their participants' data exposure will be (Rooms and Inboxes store content). also: Trust

### Lead
- **blug-outlives-operator** gap: a BLUG forms, meets, and survives without the operator. (BLUGS.md; none active yet)
- **group-request-traceable** ?: a group files a grounded request and can see what happened to it. (BLUGS.md, GitHub issues, SUPPORT.md private route)
- **use-case-becomes-recipe** ?: a user contributes a use case that becomes a recipe for others. (USE-CASES.md "Contributing") also: Build for others
- **course-policy-with-reasons** obs: an Instructor sets and explains a course AI policy with reasons drawn from their own use or refusal. also: Move beyond (when the policy is refusal; see **informed-refusal**)
- **successor-runs-playbook** ?: a Successor runs a routine operation from a playbook alone. (.agents/skills/bayleaf-ops-router)
- **structured-literacy-path** gap: a structured way to build human literacy exists beyond prose guides. (the `training/` site listed in AGENTS.md is not on disk)

### Move beyond
- **take-everything-out** ?: a user takes everything with them: files, transcripts, keys revoked, account data deleted. (pouch:L1, O1–O3; Chat export and deletion per PRIVACY.md)
- **inference-to-own-machine** ?: a user moves inference to their own machine without changing their workflow. (pouch:LH1–LH10; OpenCode provider config)
- **swap-provider-keep-context** ?: a user swaps BayLeaf for another OpenAI-compatible provider and keeps their AGENTS.md and skills. (GETTING-STARTED "boring" provider path)
- **informed-refusal** obs: a person decides not to use AI for some work and can explain why. also: Lead (when they explain it to others)
- **pattern-copied-elsewhere** ?: a Peer builder copies a pattern to another campus from the public repo and docs. also: Lead
- **platform-handed-on** gap: BayLeaf itself can be handed to an institution or a successor (politics/ACCOUNTS.md bus-factor work).

## 7. Product maps nest here

A product map (one surface, one visit, built features) lives in that product's
directory as `JOURNEYS.md` and follows the Pouch format. To nest:

1. **Map personas to factions and seed cast.** Each product persona names a
   faction and, if one fits, the seed persona it specializes.
2. **Map its backbone to platform stages.** Each product backbone step names the
   platform stage(s) it serves. A product step with no stage is a smell (feature
   without a need); a platform story no product serves is a gap here.
3. **Cite across levels** as `pouch:D10` from here, and
   `journey:egress-approved-and-recorded` from there. Product maps may keep their
   own ID schemes; new ones should prefer permanent slugs too.
4. **Keep detail down.** Implementation evidence (test names, dates, screenshots)
   belongs in the product map, not here.

Pouch, the one product map today:

| Pouch persona | Faction | Seed persona | Pouch backbone → platform stage |
|---|---|---|---|
| Lab | Students | Lab | Arrive → Arrive; Trust → Trust; Leave → Move beyond |
| Phone | Students | First-year | Bring files in, Direct, Review → First win, Deepen |
| Desk | Instructors / Researchers | TA, Grad builder | Direct the agent → Deepen, Shape; Localhost → Move beyond |
| Auditor | Governance | Reviewer | Trust → Trust |
| Commuter | Students | First-year | Work offline → Deepen |
| Analyst | Staff | Analyst | Direct, Take files out → First win |
| Interviewer | Researchers | Interviewer | Bring files in (transcription) → First win, Cross borders |
| Agent | Agents | Agent | all |

Products without a map yet: Chat, API (including Sealed and keys), Sandbox,
Desktop onboarding, Inboxes, Rooms (has AX reports in `rooms/ax/`, no story map),
landing and docs, commons.

## 8. Deriving tests

The point of this document. A test is anchored in a need when it would still be
the right test after the surface under it were rewritten.

- **Cite a story.** Every journey test names a story slug (and a product story if
  one exists). A test with no story is either an implementation test (fine, but
  labeled so) or a sign a story is missing.
- **Assert what the persona perceives or relies on**, not how the surface does it:
  "the off-campus reason is stated and the way in is one action away", not "the
  button has id `signin`". Trust stories assert the property ("only ciphertext
  leaves"), checked from outside where possible.
- **Borders are the richest test sites.** Every crossing in section 4 should have
  a test that the explanation shown is present, true and short, on every surface
  that crosses it.
- **Personas parameterize runs.** Device, network, data class and literacy
  profile become test fixtures: phone width, off-campus network, private window,
  screen reader, small on-device agent.
- **Agents run journeys too.** For each stage, an AX playtest with a small and a
  large model, reporting where the agent got lost (see the `rooms/ax/` reports and
  `pouch/notes/agent-stories-draft.md`).
- **obs stories get instruments, not assertions:** a BLUG notes template, a
  playtest protocol, a short self-assessment (issue #64). Their evidence goes in a
  sibling `evidence/` file, not here.
- **Pins are not needs.** When a prototype behavior is tested only because it
  exists today, label the test `pin:` so a rewrite may delete it without debate.

## 9. Open questions

- Is literacy six dimensions, or fewer that we can actually observe?
- Should a stage be allowed to regress (a Practitioner who stops verifying)?
  Probably yes, and some journeys are about recovering it.
- Which factions do we under-serve on purpose (sufficiency), and where is that
  written down?
- Where does the off-map terrain enter the tests: comparison stories ("why not
  just use the vendor app?") with honest answers?
- Should one shared vocabulary file (like pouch/LANGUAGE.md) cover the whole
  platform, starting with the border names in section 4?
