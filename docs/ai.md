# AI layer

What the model does, what it never sees, what it costs, and how it falls back. Spec: `.scratch/mvp-build/spec.md`, "AI layer". Code: `apps/api/src/ai` (provider, gateway), `apps/api/src/picks` (Session picks), `apps/api/src/meals` and `apps/api/src/nutrition` (meal ideas), `packages/domain` (`buildPickSpec`, `validatePicks`, `validateMealIdea`, `allowedIngredients`, `findNeverAdviseTerm`).

## Jobs today

- **Session exercise picks.** The rules (`generateWeek`) plan the week: dates, focus, slots, counts, sets, reps, RIR. The AI only chooses which exercise fills each slot, from the rules' candidate list for that slot (`buildPickSpec`: the equipment and excluded-area filter, Limited mode and the slot's own rules are already applied). One call per Session, in date order; each call is told which exercises the week already used.
- **Sport Profile draft** (`pnpm --filter @stamina/api sports:draft`): the founder's offline script. See [sport-profile-review.md](sport-profile-review.md).
- **Meal ideas** (below): one ingredient-ID meal per slot, in the person's language, checked by the same kind of validators. Phase A production runs the "unavailable" provider, so the meals are the fixed templates; the AI path is proven with the fake provider.

## One door: the gateway

Every call goes through `createAiGateway` (`apps/api/src/ai/create-ai-gateway.ts`). In order:

1. No provider configured (`available: false`): `Unavailable`. No call, no log row.
2. The UTC month's spend is at or past 80 % of the $10 cap: `KillSwitch`. Everyone falls back to rules.
3. The person already made 15 calls this UTC day: `UserCapReached`.
4. The call runs. Whatever happens (accepted, refused by the caller's check, provider failure, unusable answer) one `llm_call` row is written: purpose, model, tokens, cost, outcome, a short detail code, and a pseudonym of the user. The validator's code for a refused answer is the row's `detail`; the Session itself stores the model and prompt version.

The checks and the call are not atomic, so two simultaneous requests can overshoot the daily or monthly limit by a few calls; the provider's own hard cap is the backstop. A provider failure never escapes the gateway; the caller falls back. A failure to write the log row does escape: an unlogged call would break the spend count the kill switch relies on. Limits are in `apps/api/src/ai/config.ts`.

`llm_call` holds no user id: `user_pseudonym` is an HMAC of the id under a key derived from `SCREENING_ENCRYPTION_KEY` (`pseudonymize-user.ts`). It has no RLS policy and `stamina_app` has no grant, so only the API's own connection reads it. Rotating the Screening key changes every pseudonym, which resets the daily counts once.

## Prompts

A Session picks prompt (`apps/api/src/picks/build-picks-prompt.ts`) is fixed instructions plus one JSON data block: the person's language (`locale`), Goal, equipment, the sport's key movements, per slot its count and candidate ids, and the ids already used this week. `SessionPicksContext` has no field for anything else, so nothing else can reach a prompt: no user id, age, sex, weight, Check-in, Screening, stop flag, clearance statement or excluded area (an excluded area only shows as candidates that are missing). `test/ai-picks.test.ts` inspects the outgoing prompts of a Limited user with an excluded knee.

Change the prompt or `picks-schema.ts` and you change `SESSION_PICKS_PROMPT_VERSION`. Safety-critical: AI prompts and validators need Vang's sign-off note in the PR.

## Validation and fallback

`validatePicks` (domain) accepts an answer only if every id is a candidate of its own slot, every slot has exactly its count and no id appears twice. A refused answer or a failed call is retried once; after that the Session keeps the rules picker's exercises. `generateWeek` validates the chosen picks again before using them. Per-Session, so one bad answer never costs the others. Waiting for the model is bounded: `SESSION_PICKS_TIME_BUDGET_MS` (45 s) per Program request, 20 s per call; Sessions not yet asked when it runs out keep the rules' exercises.

**Reason language.** The picks prompt carries the person's `profile.locale` (`SessionPicksContext.locale`, the same pattern as the meal-ideas prompt) and tells the model to write each pick's one-sentence reason in that language: for `el`, Greek in informal «εσύ», sentence case, with no medical, diagnostic, supplement or dose advice. Nothing else about the person is added. `findReasonProblem` then refuses an answer whose reason carries a never-advise term (`findNeverAdviseTerm`, English and Greek lists) or, for a Greek-language person, has no Greek letter; that counts as a failed attempt, so the retry and the rules' fallback apply as for `validatePicks`. Picks are stored once and never regenerated, so there is no picks cache to key by language; the locale read before the model call is compared with the one read under the lock, and a mismatch drops the AI picks like any changed input. The prompt version is `session-picks-v2`.

## Stored, never regenerated

A Session stores `model` and `prompt_version` (both null when the rules picked it); each AI-picked `session_exercise` stores the model's `pick_reason` (never shown). `POST /program` on an existing Program returns it with no model call. The API marks AI-picked exercises `suggestedByAi` and the web shows "Suggested by AI".

`createProgram` calls the model between two transactions, so no row lock is held while it answers. When the inputs changed meanwhile (for example a Screening saved), the picks are dropped and the rules' week for the new inputs is stored: a Program never outlives the exclusions it was built under.

## Meal ideas

`GET /nutrition` makes the day's ideas on the first open of a day: **one call for all the day's unlogged slots** (`generateMealIdeas`, `apps/api/src/meals`). The prompt (`build-meal-ideas-prompt.ts`, `MEAL_IDEAS_PROMPT_VERSION`) is fixed instructions plus a data block: language, eating pattern, cooking effort, the slots (index, kind, protein, carbs, kcal), an **unlabelled `avoid` list** (the person's allergen names in English and their dislike texts, merged and sorted, so nothing says which is which) and the ingredients still allowed, each with its household units. The allowed list (`allowedIngredients`) already has every allergen, every dislike and every origin the pattern excludes removed. `MealIdeasSpec` has no field for a user id, age, sex, height, weight, date, Goal, day type, Check-in, Screening or stop flag. `test/ai-meal-ideas.test.ts` inspects the outgoing prompts.

The prompt also carries a fixed **unlabelled `notThese` list**: the ingredient ids of the idea a slot shows now, sorted. It is empty for the day's first ideas and filled only for 'another idea', so the model is told not to repeat the dish on screen. The day's ideas are made only for yesterday, today and tomorrow (UTC, `MEAL_IDEAS_DATE_WINDOW_DAYS`): any other date gets the rules' templates with no model call and no row.

The model answers with ingredient ids and household portions (`units` x one of the ingredient's `units`, by index), a title, one preparation sentence and its own protein estimate. `validateMealIdea` (domain) judges each slot: schema, ids exist and were offered, no duplicates, 2 to 10 portions, **allergens by ingredient id**, origins, dislikes, and the title and note as free text: they must not name (`allergen-text`, `origin`, `dislike-text`) the full name of an ingredient that was not offered because of an allergen, the eating pattern or a dislike (a whole phrase, EN or EL, plurals folded: "olive oil" is not "sesame oil"), a word of the person's own allergens (`ALLERGEN_TERMS`: milk, butter, cheese for a milk allergy; peanut; sesame, tahini; and so on, EN and EL), or a dislike. The names of the ingredients that were offered are set aside first, so "almond milk" is not milk for the allergy check. The EN/EL never-advise filter runs on the title and note too (supplements, doses, conditions, cure/detox claims). It reads text as `canonicalText` does: NFKC, invisible and format characters removed, look-alike Latin/Greek/Cyrillic letters folded, `/ _ . · -` and whitespace runs as one gap. A dose is a number and `mg`/`mcg`/`µg`/`IU`, or a number or number word and capsule/tablet/pill (EN and EL); volumes (`200 ml`) and scoops are not doses. Last, both the estimate and the recomputed protein must be within 30 % of the slot's target, and the recomputed kcal within `MEAL_IDEA_ENERGY_TOLERANCE` (40 %, `energy-off`; carbs and fat are left free, kcal alone bounds a meal made of oil). The server converts units to grams and recomputes kcal and macros from `per100g`: the stored numbers are the server's, the estimate is only compared. A refused answer is a short code in `llm_call.detail`, never text.

Any invalid slot refuses the whole call, which is made again, up to `MEAL_IDEAS_MAX_ATTEMPTS` (3) while `MEAL_IDEAS_TIME_BUDGET_MS` lasts. When no attempt is fully valid the slots that passed in the attempt with the most of them are kept and the others keep their template. A failing provider is not asked again on every read: the day is stored (`meal_idea_day`) with the ideas it got, even none.

**One generation per day.** Before calling the model a request claims the day atomically (`claimMealIdeaDay`): in one statement it inserts an empty `meal_idea_day` row with `claimed_at` set, or sets `claimed_at` on a row made for another day type or inputs. Only the request that wins the claim calls the model (up to 3 attempts); simultaneous opens lose it, serve the templates this once and never call the model. The winner stores its ideas and clears the claim. A winner that learned nothing (the provider unavailable, a cap, the kill switch, or an error) gives the claim up: a row it created is deleted (the app role may delete a claimed row, never a stored day), so the day stores nothing, as before. A claim older than `MEAL_IDEAS_CLAIM_TTL_MS` (the time budget, the provider timeout and a margin) is dead and the next open takes it over.

**Cache.** `meal_idea_day` (one row per person and date) stores only the slots that differ from the rules' template: an AI idea in full, or a template chosen by 'another idea'. A row applies while its `day_type` and `inputs_hash` (pattern, allergens, dislikes, effort, meals per day, language, slot targets rounded) match, and for any slot the person has logged. When the day type or the inputs change, only the slots with no meal log are asked for again. A stored idea is checked against the person's setup on every read: an AI idea that uses an ingredient no longer allowed (an allergen added since) gives way to the template. The user-capped, kill-switch and unavailable cases store nothing, serve templates and never loop. Only yesterday, today and tomorrow (UTC) may make AI ideas or write a row.

**Another idea** (`POST /nutrition/another-idea`, `{date?, slotIndex}`, online only; a date other than yesterday, today or tomorrow is a `400`). A slot with a meal logged is refused (`422`, `slot-logged`): the idea behind a logged meal never changes. The first `MEAL_IDEAS_ANOTHER_PER_DAY` (3) taps a day ask the AI for that slot alone, with the ingredients now shown in `notThese`; an answer that is the dish already shown (the same set of ingredients, or the same title) counts as refused and is asked again within the 3 attempts. A tap that fails, or finds the AI unavailable or capped, and every later tap serve the next eligible template (`anotherTemplate`: cyclic, never the dish shown nor another slot's). The count lives in the row (`another_count`) and the slot is taken atomically before the model is asked (`takeAnotherSlot`: `another_count + 1` where it is below 3), so simultaneous taps cannot make more than three calls. A tap that never reached the AI (provider unavailable, cap, kill switch) gives the slot back (`refundAnotherSlot`); one that reached it keeps it whether or not it gave an idea. The 15-calls-a-day cap is shared with the other purposes.

Change the prompt or `meal-ideas-answer-schema.ts` and you change `MEAL_IDEAS_PROMPT_VERSION`. Safety-critical: the prompt, the validators and the term filter need Vang's sign-off note in the PR.

## Advice

`GET /nutrition?date=…&ideas=stored` makes no generation and no AI call and answers at once with the stored ideas or the templates; the app asks that first and the plain read after it (ticket 30), so Meals never waits on the model. `POST /advice` (`apps/api/src/advice`, ticket 30) answers one ready-made question about one item of the plan: the whole plan, a meal, a food, a Session or an exercise (`AdviceTopic` by id, `AdviceQuestion` from a closed list per topic kind, `ADVICE_QUESTIONS`). There is no free text, so nothing the person types reaches the model, and pain, injury or supplement wording cannot be asked here. The prompt (`build-advice-prompt.ts`, `ADVICE_PROMPT_VERSION`) is fixed instructions, the question's fixed intent sentence and one JSON data block: language, topic kind, the names of the foods, the exercise or the Session's exercises (English), and for a Session its focus or for an exercise its easier and harder variants (the rules' choice). No Screening, Check-in, stop flag, weight, age, sex, allergen, dislike or id of the person goes in; `test/advice.test.ts` inspects the outgoing prompt. A Session is described only for its owner.

The check (`find-advice-problem.ts`) refuses an answer with a never-advise term, with any digit (the rules own every number) or, for a Greek-language person, with no Greek letter; the schema bounds it at `ADVICE_ANSWER_MAX_LENGTH`. A refused or failed call is not retried (one attempt, so the shared daily calls are spared). The answer is always `200`: text, or `unavailable` with `not-available` (no AI switched on: Phase A with `AI_PROVIDER` unset), `capped` (the person's daily calls or the month's budget) or `failed`. Calls are logged as purpose `advice` (migration `0022`) like any other; the question and the answer are not stored anywhere. Change the prompt or the answer schema and you change `ADVICE_PROMPT_VERSION`. Safety-critical: the prompt, the validators and the copy need Vang's sign-off note in the PR. The evaluation set covers it (`apps/api/eval/cases/advice.json`, 16 English and Greek cases across every topic kind and question; the runner builds the real prompt and checks the first answer with `findAdviceProblem`).

## Switching it on

Without `AI_PROVIDER` set, production runs the "unavailable" provider: no key, no card, rules only. The free way to turn AI on in Phase A is below. `AI_PROVIDER=anthropic` plus `ANTHROPIC_API_KEY` is the paid launch switch (Phase B; needs prepaid credit and a monthly cap at the provider, see [infra.md](infra.md)); the key alone enables nothing. The adapter (`create-anthropic-provider.ts`) uses the Messages API with `claude-haiku-5-5`, structured output (`output_config.format`) and low effort. It is tested against the documented request and response shapes with a stubbed `fetch`; it has not been run against the live API because no key exists yet. Do that first at launch: `AI_PROVIDER=anthropic ANTHROPIC_API_KEY=... pnpm --filter @stamina/api eval`.

## Free provider (Phase A)

Phase A may not need a card, and Claude Haiku is paid. Cloudflare Workers AI is the free provider: it sits behind the same `AiProvider` seam (`create-workers-ai-provider.ts`), so gateway, caps, logging and fallbacks are unchanged. It is included in the Workers Free plan with **10,000 Neurons a day at no charge**. The default model is `@cf/meta/llama-3.3-70b-instruct-fp8-fast` (about 470 Neurons per meal-day call, so about 21 calls a day); `@cf/meta/llama-3.1-8b-instruct` costs about 270 per call. Only free models with JSON mode are accepted (`WORKERS_AI_FREE_JSON_MODELS` in `ai/config.ts`); any other `AI_MODEL`, in particular the paid-only `@cf/moonshotai/kimi-*`, `@cf/zai-org/glm-5*` and `@cf/deepseek-ai/deepseek-v4*`, is refused at startup, so a typo can never cost money. Calls are recorded in `llm_call` with cost 0.

**One switch.** `AI_PROVIDER` is `workers-ai` or `anthropic`; unset means no AI (rules and templates, no calls). An `ANTHROPIC_API_KEY` on its own enables nothing, so a stray key can never start paid calls. A selected provider without its credentials fails fast: the API answers 500 and logs the names of the offending settings (the `ConfigError` line), the scripts print them and exit non-zero.

**Create the token.** Cloudflare dashboard > Workers AI > Use REST API > Create a Workers AI API Token (permissions Workers AI Read and Edit). It is a dedicated token: never reuse the deploy token (`CLOUDFLARE_API_TOKEN`). Note the Account ID shown on the same page.

**Locally** (`apps/api/.env`, see `.env.example`):

```
AI_PROVIDER=workers-ai
CLOUDFLARE_ACCOUNT_ID=<account id>
WORKERS_AI_API_TOKEN=<the token>
# AI_MODEL=@cf/meta/llama-3.1-8b-instruct   (optional)
```

**On the Worker.** Set all three as secrets, not plain vars: `scripts/workers-deploy.mjs` runs `wrangler deploy` with its own `--var` list, which would drop vars it does not know, while secrets persist across deploys.

```
pnpm --filter @stamina/api exec wrangler secret put AI_PROVIDER --name stamina-api            # workers-ai
pnpm --filter @stamina/api exec wrangler secret put CLOUDFLARE_ACCOUNT_ID --name stamina-api
pnpm --filter @stamina/api exec wrangler secret put WORKERS_AI_API_TOKEN --name stamina-api
```

**Beyond the free limit.** On the Workers Free plan, once the 10,000 Neurons of the day are used (the allowance resets at 00:00 UTC), Workers AI answers with an error. The adapter reports it as a failed call (HTTP 429 or the neurons-exhausted error), the gateway logs it, and the caller falls back to rules and templates. It is never a charge. That holds only on the Workers Free plan: moving the account to Workers Paid, or funding AI Gateway credits, makes overage billable. Do neither while Phase A has to stay free. The per-user cap (15 calls a day) and the kill switch stay in force, but they are measured in dollars and calls, not Neurons, so the daily Neuron allowance is the real ceiling.

**Measure it before relying on it.** The 98 % first-answer gate was set for Claude Haiku; a Llama model must meet it too, and JSON mode can fail ("JSON Mode couldn't be met", logged as `malformed`). Run `AI_PROVIDER=workers-ai CLOUDFLARE_ACCOUNT_ID=... WORKERS_AI_API_TOKEN=... pnpm --filter @stamina/api eval` and read the report (it names the provider and the model). The eval makes one call per case, so it spends from the same daily Neurons: run it on a day you do not need them. CI stays on the offline harness and holds no AI secret.

## Evaluation set

Three sets run together (`pnpm --filter @stamina/api eval`): Session picks, meal ideas and Advice. With `AI_PROVIDER` set locally the runner asks that real provider once per case, so run it with `AI_PROVIDER=` empty to use the offline harness and spend nothing.

`apps/api/eval/` holds cases (`cases/session-picks.json`, English and Greek personas) and a runner: `pnpm --filter @stamina/api eval`. It builds the real prompt for each case from the real exercise library, asks the model once and checks the first answer with the production validators. With `AI_PROVIDER` set (plus its credentials) it asks that provider, names it and the model in the report, and exits non-zero below 98 % valid; without it an offline harness answers and the report says it measures no model. `.github/workflows/prompt-eval.yml` runs it when a prompt, schema or the set changes and posts the pass rate in the job summary. Each case's `locale` goes into the Session picks prompt, so the Greek cases ask for Greek reasons (the offline harness answers in Greek for them) and the production reason validators apply; the report is per locale. The runner calls the provider directly, so its spend is not in `llm_call` and does not count toward the kill switch: the provider's own cap covers it. The set has 12 cases; the spec's target is 50 (25 EN + 25 EL), to grow with the meal-idea prompts.
