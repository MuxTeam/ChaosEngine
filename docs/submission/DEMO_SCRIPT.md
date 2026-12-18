# Chaos Engine video script

**Synthetic demonstration (local mode). Live Jira functionality is UNVERIFIED.** Target 4:30 in English at 1280 × 720. Hard limit under 5:00. Video — [PENDING local render and public YouTube URL].

Keep **Synthetic demonstration (local mode)** visible on every frame including transitions and cards. Burn in captions that follow the narration. Leave room below the label and above the captions for actions and metrics. Use original title and end cards, no music, third-party branding, real project data or browser chrome. Record the local test bridge only. Hold each result long enough to read it.

## 0:00–0:20 · The release decision

**Picture.** Title card, “Chaos Engine”. Reveal “Three tasks uncovered. What else is at risk?” Hold briefly before cutting to the app.

**Narration.** “Three days before release, the person covering three tasks becomes unavailable. You can see the assignments. But which other tasks will have to wait? And if you can cover only two things today, where should you start?”

## 0:20–0:45 · Set the boundary

**Picture.** Show the local project badge, JQL field and import button. Enter `assignee is not EMPTY` in the local fixture. Click once and hold on the synthetic warning.

**Narration.** “Chaos Engine helps a software team rehearse that decision. We designed it as a Forge project page for Jira. You’re watching a local simulation with ten synthetic tasks. The test bridge supplies the data. Live Jira operation is still unverified.”

## 0:45–1:10 · Read the dependencies

**Picture.** Frame all ten graph nodes. Trace A through D to F, then B through E to F. Pause on the shared path to H.

**Narration.** “Six links tell the story. One path starts at A, another starts at B. Both lead to F, the integration build in our example. From there, the release checks and rollout depend on the same work. Counting each path separately would count some tasks twice.”

## 1:10–1:40 · Configure a disruption

**Picture.** Name the scenario “Golden owner outage”. Show Owner unavailable, alpha, five working days and Reachability and exposure. Select Validate and preview. Let the risk panel settle.

**Narration.** “Alpha owns A, B and C. Let’s model five working days of unavailability. We’ll follow the blocking links to see what could be affected. We don’t have enough timing information to predict a delivery date. The preview lets us check the assumptions before saving.”

## 1:40–2:15 · Inspect the result

**Picture.** Save scenario and run simulation. Hold on 3 direct, 5 downstream and 80%. Filter to direct impact, restore all, search DEMO-H and select it. Show the evidence path. Clear the search.

**Narration.** “Three tasks are directly exposed. Five more depend on them. That gives us eight unique tasks out of ten, an eighty percent blast radius. Look at H. It belongs to another owner, yet we can trace its exposure all the way back through G, F and D to A. That chain explains why the rollout is on our list.”

## 2:15–2:50 · Choose coverage

**Picture.** Use the recovery recommendation. Uncheck C. Select beta for A and B as in the browser regression. Zoom in on the two selected tasks and capacity caveat.

**Narration.** “Now we have a choice. C is exposed, but nothing else depends on it. A and B feed both branches. Let’s suppose beta can cover those two tasks. That capacity is our assumption. The model cannot tell us whether someone is available or qualified. We would confirm that with the team.”

## 2:50–3:25 · Compare outcomes

**Picture.** Save recovery and comparison. Hold on the before and after results, then the 70 pp difference. Show C remaining exposed.

**Narration.** “With that one change to our plan, only C remains exposed. The modeled blast radius falls from eighty percent to ten percent. That’s seven fewer tasks at risk, or seventy percentage points. We still have a decision to make about C. We can now discuss it separately from the dependencies holding up the release.”

## 3:25–4:05 · Keep the evidence

**Picture.** Open Runs and export the baseline report. Show the in-app controls without browser download UI. Reopen the saved scenario, then the saved comparison. Pause on assumptions and limitations.

**Narration.** “The team can take the baseline report into planning and compare it with the recovery scenario. Here we reopen the scenario and return to the comparison. This history is simulated locally. The Forge design uses app storage for hypothetical runs and checks the current user’s access when reopening data. Production persistence still needs live verification.”

## 4:05–4:30 · Close on the decision

**Picture.** Closing card, “Can we cover A and B?” Then “Chaos Engine · MuxTeam” and “Synthetic results · Live Jira unverified”. Hold the final frame.

**Narration.** “We started with three uncovered tasks. Now we know which two sit upstream of the release, what remains exposed, and what assumption we need to check. Can we cover A and B? That’s the conversation Chaos Engine helps a team have before changing the plan.”

## Optional future footage

[PENDING separate live acceptance and recording approval.] Replace part of the setup segment only with sanitized footage of the verified build. Label its precise scope and keep the local label on every mock frame. Recheck permissions, narration, captions and runtime before publication.
