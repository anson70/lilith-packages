# Lilith packages

Music tools for the TrimUI Brick Pro with MustardOS (muOS). Unofficial; not made by TrimUI or the MustardOS team.

| | Version | | File |
|---|---|---|---|
| LILITH | 14 | The platform itself | [Lilith-muOS-brickpro-14.muxapp](Lilith-muOS-brickpro-14.muxapp) |
| APSIS | 0.12.0 | 26 engines, two rings of notes | [apsis-0.12.0.lcl](apsis-0.12.0.lcl) |
| METONIC | 0.10.0 | Five tracks of loops: four engines and pads | [metonic-0.10.0.lcl](metonic-0.10.0.lcl) |
| TAGSAM | 0.10.0 | Get a sound, cut it by ear, play the pieces, loop them | [tagsam-0.10.0.lcl](tagsam-0.10.0.lcl) |
| ROTA | 0.11.0 | A music player that you hold and turn | [rota-0.11.0.lcl](rota-0.11.0.lcl) |
| MALLEUS | 0.1.1 | A drum machine whose eight drums are bones | [malleus-0.1.1.lcl](malleus-0.1.1.lcl) |

## Try it in the browser

**<https://anson70.github.io/lilith-packages/play/>** runs the same programs in a page. Made for phones; a keyboard or a gamepad
works too. Settings stay in your browser.

## Install

1. Copy [Lilith-muOS-brickpro-14.muxapp](Lilith-muOS-brickpro-14.muxapp) to the folder `ARCHIVE` of the card and install it with the Archive Manager of MustardOS.
2. Start Lilith from Applications with Wi-Fi on. What is not on the card yet stands in a broken circle; **A** loads it.

Later versions, of Lilith too, show as a lit arc: **Y** updates one, **X** all. **START** chooses AUTO OFF, AUTO CHECK (looks at
every start) or AUTO UPDATE (also loads them). Settings, sounds and projects stay. Every file is checked against
its size and SHA-256 in `index.json` before it replaces the old one. The device only downloads, and with
AUTO OFF it asks for nothing until a button is pressed.

A `.lcl` can also be copied to `ROMS/Lilith` by hand.

## Licences and source

* APSIS and METONIC are GPL-3.0-only. METONIC plays APSIS's engines. APSIS stands on Clipper's engines (GPL-3.0-only, with parts under other licences) and the vocal core of
  CHIMERA (MIT). The complete source of both, with the scripts that build it for the device and for the browser, is [apsis-0.12.0-source.zip](apsis-0.12.0-source.zip).
* Lilith's launcher is GPL-3.0-or-later.
* The browser version uses [browser_wasi_shim](https://github.com/bjorn3/browser_wasi_shim) (MIT or Apache-2.0).
* TAGSAM and the shared code are Apache-2.0 and MIT.
* ROTA is Apache-2.0, with dr_libs and stb (public domain or MIT) and parts of Noto Sans (OFL-1.1).
* MALLEUS is Apache-2.0, with the letters of LILITH in a bolder form (OFL-1.1). Its acoustic drums were measured on recordings of the Versilian Community Sample Library (CC0).

The licence texts are in `licenses/` and inside every package.
