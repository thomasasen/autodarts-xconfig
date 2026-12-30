# Mini Golf audio (release candidate)

The public game contains only original procedural, non-musical Foley: start, miss, ball strike, roll, dull/metal collision, cup, water and applause cues. It contains no third-party recordings, music, download URLs, credentials or provider media. No background music is played by default.

A player may optionally select a previously prepared, authorized local Mini Golf audio JSON pack via the lobby. The exact accepted schema, file length and SHA-256 are pinned by the game. The file remains in memory for the mounted game; it is not uploaded, fetched from a provider, persisted as a preference or bundled into the userscript. Invalid, missing, or cleared files use original Foley and no background music. The local pack is not a public release artifact and is not included in the repository. The player supplies their own authorized local material; this feature does not grant rights to redistribute it.

The optional pack supports seven event cues and five background tracks, independent effects/music controls, validated loop boundaries and playback cancellation. Audio is strictly presentation-only and cannot change gameplay. Public tests use generated nonmusical original pulse fixtures; an optional private test accepts an explicit environment-provided local file, never downloads recordings. Source/processing evidence for the privately supplied pack is retained separately, not in this public release candidate.

Before distributing any third-party audio independently or in a game resource, the distribution rights must be confirmed. The release intentionally avoids that issue by excluding the pack and every embedded recording.
