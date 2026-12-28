# Vault Cracker – Code Red (original soundtrack)

**Released separate media component in xConfig 3.11.0 (GPL-2.0-only).**

Code Red is an original composition made for this game in 4/4 at 126 BPM, 16 bars. It does not sample a commercial recording or reproduce a film theme. The exact user-approved stereo Vorbis asset is `src/assets/vault-cracker/Code-Red-Loop.ogg` (515,234 bytes, SHA-256 `263726b2f8ee183c84875c5a63da78f94dc29de05136ce7748c445fb6d909f53`). The deterministic embedded base64 module reproduces those exact bytes; the browser decodes once and loops locally, with no runtime download. `node scripts/sync-vault-cracker-music.mjs` verifies the raw file and its module; `--write` regenerates only if the approved raw digest matches. The runtime has separate persistent music toggle/volume from original event SFX; the SoundFont is not bundled as a runtime instrument resource.

## Instrument provenance and media licensing boundary

The score was rendered using FluidSynth 3.3.4 on Debian with the TimGM6mb General MIDI SoundFont, SHA-256 `c5378b62028c920cb11e4803327983fee2f2cdff5dc89c708e39da417e51c854` (not embedded in the userscript; included unmodified in the separate source archive). The [Debian copyright notice](https://metadata.ftp-master.debian.org/changelogs/main/t/timgm6mb-soundfont/timgm6mb-soundfont_1.3-5_copyright) identifies Tim Brechbill (2004) and David Bolton (2010), GPL version 2 for the SoundFont, and describes its samples as original, public domain or GPL-covered. The exact notice and GPL-2 text are retained here in `CODE-RED-SOUNDFONT-NOTICE.txt` and `CODE-RED-GPL-2.txt`. No exception specifically authorizing unrestricted rendered sample output was identified in that notice.

The repository's existing MIT license covers the project code; it does not relicense third-party samples or the rendered soundtrack. Conservatively, Code Red Ogg and its byte-identical embedded data are offered as a separate media component under **GPL-2.0-only**; the code remains MIT. The original score and its rendering source are supplied under the same media-license terms, with the original TimGM6mb sample copyright and license notices preserved. This public distribution was expressly authorized by the project owner. This is a conservative licensing choice, not a legal conclusion on whether GPL obligations independently attach to rendered audio.

Download the [complete corresponding-source ZIP](Code-Red-Complete-Source.zip) from this repository or directly from the [immutable xConfig v3.11.0 tag](https://raw.githubusercontent.com/thomasasen/autodarts-xconfig/v3.11.0/docs/party-games/music/code-red/Code-Red-Complete-Source.zip). It contains the **unmodified** TimGM6mb SoundFont, exact original rendering/score script, instrument copyright notice and GPL-2 license text. Archive SHA-256: `a1f27ba0f8b22770fa3a03eb02383195c000f25b9f445fbabe33cda38c118bd9` (5,572,225 bytes); the SoundFont is never embedded in the userscript or fetched at runtime. The corresponding source is provided alongside the media without requiring a separate account or fee, not just as an upstream link. See [the full GPL-2 text](CODE-RED-GPL-2.txt), [SoundFont notice](CODE-RED-SOUNDFONT-NOTICE.txt) and [Debian source package](https://packages.debian.org/bookworm/timgm6mb-soundfont). The full userscript includes the separate media license and a version-specific source link; the lightweight metadata file retains only program metadata.

## Reproduction

`compose_code_red.py` is the exact original score/render script. For a local authorized reproduction on Debian, install FluidSynth 3.3.4, Python with NumPy and SciPy, the exact authorized SoundFont at `/usr/share/sounds/sf2/TimGM6mb.sf2`, and FFmpeg with libvorbis. Confirm the SoundFont hash above. Run the supplied script in a separate scratch directory (it writes the WAV in its current directory), then encode:

```sh
python3 compose_code_red.py
ffmpeg -v error -y -i Vault-Cracker-Code-Red-Loop.wav -c:a libvorbis -q:a 5 Vault-Cracker-Code-Red-Loop.ogg
```

Original WAV SHA-256: `4b7df69b3dfe100679e9ae333d8b07d03f050a41f2d0d81afb94cfc74224be17`. Source renders 44.1 kHz stereo. The checked-in approved Ogg is the canonical binary; library/codec version differences may affect a fresh render or encode. Do not silently substitute a regenerated file. The reference decode is 1,344,000 stereo frames at 44.1 kHz (30.47619 seconds), peak 0.7773, RMS 0.10318 and loop seam jump about 0.00335.
