# Bike sprites

Every bike has three pictures here: `-rider` (with its rider, no tires), `-bike` (no rider, no tires) and `-wheel`. They are listed in `sprites.json`.

The built-in art is drawn by `art.js`, and these files are stored copies of it. A bike whose entry says `"use": true` is drawn from its files instead, with turning wheels added by the game.

New art: 1110 x 708 px, transparent, facing right. Wheel centers at x 393 and 777, y 564 (long bikes: x 303 and 867). Tire radius 90 px. Import with `python3 tools/import_sprites.py FOLDER`.
