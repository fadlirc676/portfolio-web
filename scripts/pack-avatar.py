"""Pack the starter hero's numbered RGBA PNG sequence into two WebP assets."""

import argparse
from pathlib import Path

from PIL import Image

FRAME_COUNT = 61
FRAME_SIZE = (1015, 1549)
HEAD_BOX = (120, 0, 900, 704)
TILE_SIZE = (448, 404)
COLUMNS = 8
ROWS = 8


def pack(source: Path, output: Path) -> None:
    tile_width, tile_height = TILE_SIZE
    atlas = Image.new("RGBA", (COLUMNS * tile_width, ROWS * tile_height))
    poster = None

    for index in range(FRAME_COUNT):
        path = source / f"{index:03}.png"
        with Image.open(path) as frame:
            if frame.size != FRAME_SIZE or frame.mode != "RGBA":
                raise ValueError(f"{path.name} wajib berupa PNG RGBA {FRAME_SIZE[0]} × {FRAME_SIZE[1]}.")
            if frame.getchannel("A").getextrema()[0] == 255:
                raise ValueError(f"{path.name} tidak memiliki transparansi.")
            if index == FRAME_COUNT // 2:
                poster = frame.copy()
            tile = frame.crop(HEAD_BOX).resize(TILE_SIZE, Image.Resampling.LANCZOS)
            atlas.paste(tile, (index % COLUMNS * tile_width, index // COLUMNS * tile_height))

    output.mkdir(parents=True, exist_ok=True)
    assert poster is not None
    poster.save(output / "avatar-demo.webp", format="WEBP", quality=90)
    atlas.save(output / "avatar-frames.webp", format="WEBP", quality=88, method=6)
    print(f"Aset avatar siap di {output}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("frames", type=Path, help="Folder sumber yang berisi 000.png hingga 060.png")
    parser.add_argument("--output", type=Path, default=Path("public/media"))
    args = parser.parse_args()
    pack(args.frames, args.output)
