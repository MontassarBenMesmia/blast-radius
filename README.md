# Blast Radius

Finds what else could break when an ABAP class changes, including links that ordinary searches cannot see.

[Try the results page](https://montassarbenmesmia.github.io/blast-radius/)

ABAP, the language of SAP systems, can choose what to run from a name held in data:

```abap
CONCATENATE 'ZCL_ABAPGIT_OBJECT_' is_item-obj_type INTO rv_class_name.
...
CREATE OBJECT ri_obj TYPE (lv_class_name)
```

This is how abapGit creates `ZCL_ABAPGIT_OBJECT_TABL`, the class that handles database tables. That full name appears nowhere else in its production code, so a text search and a list of direct references both say nothing depends on it. Three places do.

I built this for an application to [Conduct](https://conduct.ai), whose [Ensemble page](https://conduct.ai/ensemble) promises to let teams "See the impact before you build". It is an independent project.

## Result

30 questions, 31 hidden links, two real projects ([abapGit](https://github.com/abapGit/abapGit) and [abap2xlsx](https://github.com/abap2xlsx/abap2xlsx), about 212,000 lines together).

| Method | Found | Missed | False alarms |
|---|---|---|---|
| Text search | 3 | 28 | 6 |
| Code map (direct references and quoted names) | 2 | 29 | 0 |
| Code map, flagging every unclear call | 31 | 0 | 652 |
| Agent with Claude Haiku 5.5, three runs | 30, 30, 30 | 1, 1, 1 | 1, 1, 2 |

An agent answer took 28 seconds on average.

**These are not the first numbers I got.** The first scoring gave 27, 29 and 27 links found. The citation check was rejecting correct answers written as `ZCL_A (src/zcl_a.clas.abap)` instead of `ZCL_A`. I fixed the check after seeing those rejections and scored the same saved answers again. The model was not rerun.

## How it works

1. **Code map.** [abaplint](https://github.com/abaplint/abaplint) parses the code. The map records direct references, class parents and interfaces, and every call that picks its target by name.
2. **Agent.** Claude Code runs with no built-in tools and none of the user's settings. It gets five read-only tools over MCP: list the dynamic calls, find direct users, look up a class, search text and read lines.
3. **Citation check.** Every claimed link must point at a real dynamic call. Anything else is dropped. After the fix above it dropped one claim in 90 answers, so the model rarely made up a location.

The agent can also answer "can't tell" when a name comes from outside the code. It got both such cases right in all three runs.

## Run it

Needs Node 22.18 or later and Git.

```
npm ci
npm run fetch
npm run demo -- handler-tabl
npm test
npm run score
```

These use the saved answers and need no AI account. To ask the agent again, sign in to Claude Code and run `npm run agent -- haiku my-run`. The three saved runs would have cost about $0.35 each at API prices.

## What it gets wrong

- All three runs missed the same link: abapGit reads its version from a class named only in `.abapgit.xml`. The search tool covers that file, but the agent never followed it.
- It gave 5 to 8 unneeded "can't tell" answers per run.
- Some of those were my omission. The agent noticed that abapGit can also take a class name from the `serializer` attribute of a repository file. My answer key doesn't include that path. I left the key as it was, so those answers still count against the agent.

## Limits

- I wrote the answer key myself, with AI help, by reading the code. The first commit contains it, before any agent run.
- The 31 links come from about ten patterns, so they are not 31 independent tests.
- Direct references come from the same parser the code map uses. The scores measure hidden links, not the parser.
- Both projects are public and may be in the model's training data.
- The questions cover classes and one interface. Nothing was tested on a live SAP system, on configuration tables or on company code.

Built with Claude Code. MIT licence. abapGit and abap2xlsx keep their own licences and are downloaded, not copied here.
