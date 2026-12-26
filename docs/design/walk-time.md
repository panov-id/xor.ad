# Time of the full walk with a node (T-090.1, measured anew in T-090.15)

26.12.2026, one machine (8 cores, 14 GB of memory), the same code and index, one run after the other:
`flow compose run -f tests.compose.yml --rm app-walk-lost t082 parts=<n>`. The numbers are the walk's own last lines, kept in
[walk-time/parts1.txt](walk-time/parts1.txt) and [walk-time/parts2.txt](walk-time/parts2.txt); the comparison below in [walk-time/keys.txt](walk-time/keys.txt).

| | one after another, `parts=1` | side by side, `parts=2` (the default) |
|---|---|---|
| time | 1035 s | 657 s (37% less) |
| screens / frames | 121 / 484 | 121 / 484 |
| missed / failed | 0 / 0 | 0 / 0 |
| least free memory, MB | 2346 (6116 at the start) | 3481 (5345 at the start) |
| swap in use, MB | 9668 -> 11957 | 10284 -> 11815 |
| most load average | 20.07 | 23.17 |
| cores taken by the container, on average | 1.0 | 1.6 |

Memory, swap and load are the whole machine's: about 10 GB of swap was in use before either run began, and unit tests ran beside the second one
(`parts=1`). The walk's own share is the last row.

## The checks are the same

The findings of both walks, by the keys of `scripts/design/check-design-baseline.py`:

```
frames old 484 new 484 only old 0 only new []
records old 484 new 484 dup 0
keys old 200 new 197 common 197
GONE arrival-check@390   stretched-w  arrive-check-sign
GONE departure-check@390 stretched-w  move-check sign
GONE departure-check@820 stretched-w  move-check sign
```

The three are not lost checks. Both screens show the four signs of a random code («N693» in one run, «TP35» in the other); the rule
compares the width of a tile with the width of its sign and speaks when three tiles are alike, so it depends on how many digits came up.
The layout of both frames is the same.

## What is not proved

The time before T-090.1 («about 56 min», the implementer's report) and the first run in parts (997 s) stood in run logs that are gone:
flow keeps the last 20. This page replaces them; the gain claimed is the one in the table.
