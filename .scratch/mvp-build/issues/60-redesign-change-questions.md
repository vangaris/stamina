# 60: Redesign the Change questions

**What to build:** The Change questions in the design's two steps, with Undo in a toast.

**Blocked by:** 59: The Add sheet: I played and Add event

**Status:** ready-for-agent

**Phase:** redesign (no payment method needed; does not block the friends test)

**Roadmap week:** redesign

Spec: `docs/designs/stamina-app-redesign.md`. Visual reference: `docs/design/stamina-app/`.

## To do (agent)

- [ ] Step one picks the Scope and step two an Option; every Option, its Scope and its text come from the rules, and a Scope is never widened
- [ ] Typing an idea, the health-wording notice and Keep the plan still work
- [ ] Nothing changes until the person accepts; after accepting, a toast offers Undo, and Undo is also reachable after the toast is gone
- [ ] The toast is announced and its action can be reached by keyboard and screen reader before it closes
- [ ] **`/code-review`** run and its findings fixed

## Notes

- Spec row 7: no new change rule in this ticket.
- Created 2026-11-29 from the Claude Design prototype.
