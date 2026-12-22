# Making the voices and sounds of The Last Meridian on a PC with a graphics card

Nothing in here changes the game. The PC makes audio and pushes it; the game's own session puts it in, rebuilds and tests.
The player has asked for the voices to be as good as possible: full-size model, several takes of every line, and nothing made smaller on the way (24 kHz FLAC is what the model gives). If a line is still flagged at the end, run it again with a higher `VOICE_MORE`.

Everything can be stopped and run again: finished takes are skipped, and nothing is written over.

Run one of the two jobs at a time (both together do not fit in 16 GB of video memory).

## Get this folder (the whole history is large, so only the newest state)

    git clone --depth 1 --branch claude/great-volta-mbsf0t https://github.com/clonevpn333-bot/game C:\Meridian\game

## 1. Voices: 877 lines, 61 of them already made

The cast is fixed. Every character has a saved voice in `voice/voices/*.breeze` that the player picked or approved; do not design new ones and do not use another speech engine (the player ruled out Kokoro).

1. Breeze TTS 2, prebuilt for Windows, Vulkan: https://github.com/HoppouAI/Breeze-TTS-2.cpp/releases (we used commit 155e608). Unpack to `C:\Meridian\breeze`.
2. `breeze-tts-2-f16.gguf` (6.3 GB), and the `audio_tokenizer` folder if the model page says it is needed, from https://huggingface.co/HoppouAI/Breeze-TTS-2.cpp to `C:\Meridian\breeze`. F16, not a smaller one: quality comes before speed.
3. `C:\Meridian\breeze\spk.onnx` from https://huggingface.co/Wespeaker/wespeaker-voxceleb-resnet34-LM/resolve/main/voxceleb_resnet34_LM.onnx (rename it). It checks that a take still sounds like the same person.
4. Python 3.11 or later: `pip install numpy scipy soundfile onnxruntime faster-whisper`. Whisper listens back to every take and rejects wrong words.
5. PowerShell, from the clone:

        Copy-Item -Recurse meridian\pc-kit\voice C:\Meridian\voice
        $env:PYTHONUTF8=1; $env:VOICE_OUT="C:/Meridian/voice"; $env:BREEZE="C:/Meridian/breeze"
        $env:BREEZE_BIN="C:/Meridian/breeze/breeze-server.exe"   # wherever it was unpacked
        $env:BREEZE_ARGS="--no-warmup"; $env:VOICE_MORE=4        # the card is used unless --cpu is given; four extra takes of every line, best one kept
        python meridian\tools\voice\batch.py status              # expect: 61/877 lines
        python meridian\tools\voice\batch.py lines 18.s2 24.a 35.r2 1.b    # a first try: these should print and be written to takes\
        python meridian\tools\voice\batch.py lines --all

`status` says what is done and what is still flagged. If `breeze-server.exe` refuses an option, `breeze-server --help` has the current names.

Acting directions, accents and pronunciation are in `tools/voice/cast.py`. Leave them as they are; say so if something sounds wrong and the game's session will change it.

## 2. Sounds: 74 descriptions, 11 already made

1. `git clone --depth 1 https://github.com/OpenMOSS/MOSS-TTS C:\Meridian\moss-src`, then copy its folder `moss_soundeffect_v2` to `C:\Meridian\moss\src\moss_soundeffect_v2`.
2. The whole of https://huggingface.co/OpenMOSS-Team/MOSS-SoundEffect-v2.0 to `C:\Meridian\moss\w` (about 10.5 GB).
3. Python 3.12: torch and torchaudio with CUDA 12.8 or later (a 50-series card needs it), and the packages in that folder's `pyproject.toml` (gradio is not needed).
4. PowerShell:

        $env:PYTHONUTF8=1; $env:MOSS="C:/Meridian/moss"; $env:SFX_OUT="C:/Meridian/sounds"
        $n = (Get-Content meridian\tools\sfx\sounds.json -Raw | ConvertFrom-Json).PSObject.Properties.Name
        python meridian\tools\sfx\make.py steps_stone --takes 1 --steps 40       # a first try
        python meridian\tools\sfx\make.py @n --takes 3 --steps 100

## Sending it back

Without git on the PC: zip the two folders below, with the same layout, and upload the zips to the game's session. Zips under about 100 MB each are easiest.

Copy to the clone, on a branch of its own called `claude/meridian-audio`, and push:

- `C:\Meridian\voice\takes` (only files named in `done.jsonl`), `done.jsonl` and `failures.jsonl` to `meridian/voice-pc/`
- `C:\Meridian\sounds` to `meridian/sfx-pc/`

FLAC as it is, or opus at 96k if it is more than about 200 MB. In parts is fine, and early parts are useful. Do not push to `claude/great-volta-mbsf0t`: the game is being worked on there.
