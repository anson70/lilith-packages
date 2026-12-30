# Lilith packages

Music tools for the TrimUI Brick Pro with MustardOS (muOS). Unofficial; not made by TrimUI or the MustardOS team.

| | Version | | File |
|---|---|---|---|
| Lilith | 6 | The platform itself | [Lilith-muOS-brickpro-6.muxapp](Lilith-muOS-brickpro-6.muxapp) |
| Apsis | 0.6.0 | 24 engines, two rings of notes | [apsis-0.6.0.lcl](apsis-0.6.0.lcl) |
| Orrery | 0.1.0 | Five tracks of loops: four engines and pads | [orrery-0.1.0.lcl](orrery-0.1.0.lcl) |
| Sampler | 0.3.1 | WAVs on pads, chopped by themselves | [sampler-0.3.1.lcl](sampler-0.3.1.lcl) |
| Melody | 0.1.4 | Eight buttons, one scale, any WAV | [melody-0.1.4.lcl](melody-0.1.4.lcl) |

## Try it in the browser

**<https://anson70.github.io/lilith-packages/play/>** runs the same programs in a page. Made for phones; a keyboard or a gamepad
works too. Settings stay in your browser.

## Install

1. Copy [Lilith-muOS-brickpro-6.muxapp](Lilith-muOS-brickpro-6.muxapp) to the folder `ARCHIVE` of the card and install it with the Archive Manager of MustardOS.
2. Start Lilith from Applications and press **X**. The page GET lists what can be loaded over Wi-Fi; **A** loads it.

Later versions, of Lilith too, come through the same page. Settings, sounds and projects stay. Every file is checked against
its size and SHA-256 in `index.json` before it replaces the old one. The device only downloads, and only while GET is open.

A `.lcl` can also be copied to `ROMS/Lilith` by hand.

## Licences and source

* APSIS and ORRERY are GPL-3.0-only. ORRERY plays APSIS's engines. APSIS stands on Clipper's engines (GPL-3.0-only, with parts under other licences) and the vocal core of
  CHIMERA (MIT). The complete source of both, with the scripts that build it for the device and for the browser, is [apsis-0.6.0-source.zip](apsis-0.6.0-source.zip).
* Lilith's launcher is GPL-3.0-or-later.
* The browser version uses [browser_wasi_shim](https://github.com/bjorn3/browser_wasi_shim) (MIT or Apache-2.0).
* Sampler, Melody and the shared code are Apache-2.0 and MIT.

The licence texts are in `licenses/` and inside every package.
