# uniPEQ

uniPEQ is a universal companion app for the parametric EQ built into USB DACs, dongles, headphones and IEMs.  
It reads the EQ stored on the device, lets you change it on a graph, and writes it back.

## Get it

| You have                                     | Use                                                                                                                                                                                                                                                                    |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A Windows, macOS, Linux or ChromeOS computer | The **web app** at <https://unipeq.com> <br><sub>Needs Chrome, Edge or another Chromium-based browser.</sub><br><sub>You can also install it as an app from the browser.</sub>                                                                                                                             |
| An Android phone or tablet                   | The **Android app**. <br>[<img alt="Get it on Google Play" height="60" src="https://play.google.com/intl/en_us/badges/static/images/badges/en_badge_web_generic.png" />][PLAYSTORE] or the [APK from GitHub Releases][RELEASES] |
| An iPhone or iPad                            | Not supported.<br><sub>iOS doesn't let apps or browsers talk to USB audio devices.</sub>                                                                                                                                                                                               |

> uniPEQ talks to devices over USB HID.  
> A browser needs WebHID for that, and only Chromium-based browsers on a computer have it. Firefox and Safari can't connect to a device.  
> Chrome on Android doesn't have WebHID either, so use the Android app on Android.
>
> Devices that connect over Bluetooth or USB serial aren't supported yet.

[PLAYSTORE]: https://play.google.com/store/apps/details?id=kr.potatosalad775.unipeq
[RELEASES]: https://github.com/potatosalad775/uniPEQ/releases/latest

## Supported devices

<!-- devices:start -->

<!-- Generated from src/lib/data/eqcaps-bundle.json by `npm run data:snapshot`. Edit scripts/readme-devices.ts, not this block. -->

uniPEQ works with **145 USB devices from 21 brands**, plus 24 Walkplay device groups that each cover many dongles sold under other names.

<details>
<summary>All supported devices</summary>

| Brand | Models |
| --- | --- |
| AZLA | AIM, JYP, SMART DAC, THREE STARS Earphones, USB DAC-A500 |
| BGVP | MX1 |
| CrinEar | Protocol Max, Protocol Micro |
| ddHiFi | BLUE ROSE, DSP Cable, DSP IEM, HiFi DSP Audio with PD |
| EarAcoustic Audio | OSHUN DECO |
| EPZ | TP13, TP65 |
| FiiO | Air Amp, Air Link, BR15 R2R, BT11, BTR13, BTR15, BTR17, BTR19, BTR25, DM15 R2R, FG3, FP3, FX17, FX25, Game Engine, Game Engine Mini, JD1 Gaming, K13, K13 R2R, K15, K17, K19, KA15, KA17, KG13, LS-TC2, Oak Nano, Q7, QX11, QX13, Retro Nano, TS13 |
| Fosi Audio | C1, C3, DS3, ZH1, ZH3 |
| JadeAudio | JA11, JIEZI, JK13, ROO, Trustblu |
| JCally | KT02H20 |
| Kiwi Ears | AD1, AD1 Pro, Allegro BAL, Allegro Mini, Allegro Nano, Allegro Pro, Belle, Chorus, Coda, KT-0211L USB DAC, S-Link, S-Link (Type-C 0.78 Mic), SpaceTouch USB Audio, Stardust, USB D1 |
| Letshuoer | DT04 |
| Moondrop | AG Rays, CDSP, Chu 2 DSP, Dawn Pro 2, Deco Audio System, DHA15, E.S. combo, Echo A, ECHO-B, Echo-BP, FreeDSP, FreeDSP Mini, FreeDSP Pro, Gaming Maestro, GM01 Pro, HiFi with PD, INN Deco75-DH Audio, Marigold, MD-QT-042, MM3A, Moonriver 3, Old Fashioned, POSITION, Quark2, Rays |
| NiceHCK | 10th Anniversary Edition, Octave, PureAural, StringSnow, Tears |
| Null Audio | EUC-01, KT02H20 USB DAC |
| Qudelix | 5K, 5K Plus, T71 |
| Snowsky | Kora, Mage, Melody, Tiny A, Tiny B |
| Tanchjim | Bunny DSP, Bunny for Gaming, DSP M, DSP S, EA Force, Fission, Fission Rational HiFi Edition, FOLA, OLA II DSP, One DSP, Origin AT, Pinto DSP, Rita AT DSP, Rita DSP, Space II, Space Pro, Space Pro AT, Stargate II, Tanya DSP, Zero DSP, Zero Ultima |
| TANGZU | AMBER LION, LZD PRO, NE ZHA2, SUN LU BAN |
| Topping | D900, DX1 II, DX5 II, DX9 Discrete, E50 II |
| Truthear | KEYX |
| Walkplay (device groups) | CS431XX, CS43131 HiFi Audio DSP, CS43198 HiFi DSP Audio, Dual CS43198, ES9039, ES9039 HiFi DSP Audio, SchemeNo10 devices, SchemeNo11 devices, SchemeNo13 devices, SchemeNo15 devices, SchemeNo16 devices, SchemeNo17 devices, SchemeNo18 devices, SchemeNo19 devices, SchemeNo20 devices, SchemeNo21 devices, SchemeNo24 devices, SchemeNo25 devices, SchemeNo26 devices, SchemeNo27 devices, SchemeNo28 devices, SchemeNo29 devices, SchemeNo30 devices, SchemeNo2801 devices |

</details>

<sub>Device list from eqcaps data of 2026-12-26.</sub>

<!-- devices:end -->

To check a model or see its EQ limits, search the
[eqcaps device database](https://potatosalad775.github.io/eqcaps/?connection=hid). The app reads the same
database online, so it may already support devices added after this list.

**No device yet?** Pick the *demo device* on the EQ tab to try every feature without one.

**Device missing, won't connect, or shows wrong limits?** Report it to
[eqcaps](https://github.com/potatosalad775/eqcaps/issues), where uniPEQ gets its device data. Report
problems with the app itself in [uniPEQ's issues](https://github.com/potatosalad775/uniPEQ/issues).

## Features

- **Graph editor.** Drag, pinch or scroll to shape the curve, or type the exact frequency, gain, Q
  and filter type. Undo and redo.
- **Writes as you edit.** Changes reach the device after a short pause. You can change the delay or
  turn it off.
- **Device controls.** On devices that have them: separate left and right EQ, the presets stored on
  the device, and settings such as gain, DAC filter and crossfeed.
- **Presets.** Save, tag, search, import and export your own presets. Each one shows how well it
  fits the connected device.
- **Live link with [modernGraphTool](https://github.com/potatosalad775/modernGraphTool).** Pair by
  QR code or link, and the EQ you build against a headphone measurement plays on your device as
  you edit. On Android, open the
  [modernGraphTool database](https://github.com/potatosalad775/modernGraphTool/discussions/86) in
  your phone's browser and pair it with the uniPEQ app.
  [How the link works](https://potatosalad775.github.io/modernGraphTool/docs/features/unipeq-link/).

## Contributing

You don't need to write code to help.

- **Translate the app.** [Open it in Fink](https://fink.inlang.com/?repo=potatosalad775/uniPEQ&project=project.inlang)
  to fix a translation or add your language from your browser. You need a GitHub account. Partial
  translations are welcome, and anything untranslated shows in English. See
  [Translating](CONTRIBUTING.md#translating).
- **Report a device** that's missing or misbehaves to
  [eqcaps](https://github.com/potatosalad775/eqcaps/issues). uniPEQ gets its device list from there.
- **Report a bug or suggest a feature** in [uniPEQ's issues](https://github.com/potatosalad775/uniPEQ/issues).
- **Send code.** Pull requests are welcome. [Development](#development) gets you started.

## Development

```sh
npm install
npm run dev        # http://localhost:5173
npm run android    # build, install and start the debug app on a connected phone
```

Setup, tests, the Android toolchain, CI and releases are in [CONTRIBUTING.md](CONTRIBUTING.md).

## License

uniPEQ is free software under the [GNU General Public License v3.0 or later](LICENSE). The app lists
the licenses of the software it ships under **Settings → Open-source licenses**.

[eqcaps](https://github.com/potatosalad775/eqcaps), which holds the device data and protocols, is
MIT (code) and CC0 (data).
