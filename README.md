# Paws on the Page

A black cat, a ball of red yarn and a story that moves out of their way.

## Play offline

Extract the ZIP, then double-click the **index.html** file next to this guide. It works in a modern browser without a server or an internet connection. The artwork, styles, stories and sounds are built in.

| Action | Mouse or touch | Keyboard with the page focused |
| --- | --- | --- |
| Move the yarn | Move the pointer or drag across the text | Arrow keys |
| Swat with both paws | Click or tap the text | Space |
| Jump and swat | Double-click or double-tap the text | Enter |
| Pet the cat | Click or tap the cat | Move over the cat and press Space |
| Return the yarn to its starting point | — | Escape |

Pet the cat three times, pausing between clicks to see each reaction. She closes her eyes and nuzzles your hand, winks and waves, then covers her eyes for a game of peekaboo. The next click starts the sequence again. She stays seated and leaves the yarn where it is. Watch for an occasional slow blink, double blink or flick of the tail while you read.

The words flow around the moving shapes. Small idle movements leave the line breaks in place. If your device requests reduced motion, the cat responds with quieter facial expressions and skips the idle movements and leap.

The two hints at the bottom are also buttons. Select **Edit text** to switch between the original story and its shorter English version, or paste your own text. Choose **Done** to apply it. Short passages repeat to fill the page.

The editor accepts up to 16,000 characters. It saves your text in your browser when local storage is available. Some browsers limit storage for local files. Keep a separate copy of anything you want to keep. No text is uploaded.

## Sound

The three Epidemic Sound recordings are embedded in the page for offline playback. Audio starts with your first interaction.

| Gesture | Recording | Timing |
| --- | --- | --- |
| Pet the cat | Funny Aoo | As the cat reacts |
| Single-click the text | Wobble Bloop | When both paws first touch the yarn |
| Double-click the text | Plop Tiny Sweep | When the cat takes off |

A second press within 320 ms near the first one cancels the pending single-click sound. The jump plays once. The same timing applies to taps.

## Change the source

Edit files in **src/**, then run `node build.mjs` from this folder to rebuild the standalone file. The build uses only standard Node.js modules. It overwrites the top-level **index.html**.

| File in src/ | What it controls |
| --- | --- |
| index.html, page.css | Interface, editor, colors and responsive layout |
| story.js | Both English readings |
| play.js | Pointer, touch and keyboard input, story editing and animation timing |
| motion.js | Paw paths, contact points and jumps |
| reactions.js | Petting sequence, blinking, tail swishes and ear twitches |
| kitten.js, toy.js, brush.js | Cat and yarn drawing, geometry helpers |
| typesetter.js | Line breaks and space around moving shapes |
| sound.js | Playback timing and volume for each gesture |
| recordings.js | Embedded MP3 data for the three recordings |
| paw.svg | Browser tab icon |

## Preview or host the modular version

To preview source edits directly, run `python3 -m http.server 8000 --bind 127.0.0.1 --directory src` in this folder and open <http://127.0.0.1:8000/>. Press Ctrl+C to stop the server.

For a static host, upload the contents of **src/** together. You can also use the standalone file by itself. Neither version needs a backend.
