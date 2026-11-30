"""Rebuild the generated design-canvas frames: build.py <out_dir>. T-022."""
import importlib.util
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[2]
ORDER = ["kit_nav", "widths", "nav_sub", "map_scale", "wrap", "night_ru"]


def main(argv):
    if len(argv) != 2:
        print("usage: build.py <out_dir>", file=sys.stderr)
        return 2
    out = Path(argv[1])
    out.mkdir(parents=True, exist_ok=True)
    for name in ORDER:
        path = HERE / f"{name}.py"
        if not path.is_file():
            print(f"нет модуля {name}", file=sys.stderr)
            continue
        spec = importlib.util.spec_from_file_location(name, path)
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        mod.build(out, REPO)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
