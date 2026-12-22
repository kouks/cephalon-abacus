# Notices and attributions

Cephalon Abacus is a fan project. It is not affiliated with or endorsed by Digital Extremes. Warframe, the Warframe logo and Evolution Engine are registered trademarks of Digital Extremes Ltd.

## Licences

- **Code:** the [MIT licence](LICENSE), at the root, except `packages/app/src/mods/polarityGlyphs.ts` and the images in `packages/app/src/damage/icons/` and `tests/e2e/screenshots/`, which are DE's art (below).
- **Game data:** CC BY-NC-SA 3.0, as below. `packages/data/library/`, `packages/importers/wiki/` and `packages/importers/overrides/` each hold its legal code as `LICENSE`.
- **Guides:** the guides in `packages/app/src/guides/content/` draw on the wiki, so they are shared under CC BY-NC-SA 3.0 too, its legal code there as `LICENSE`. Each names its sources.

## Game data from the Warframe Wiki

The game library (`packages/data/library/`) and the wiki's data modules saved in `packages/importers/wiki/` come from the [Warframe Wiki](https://wiki.warframe.com), by its contributors. The library is written from the wiki's data modules and the hand corrections in `packages/importers/overrides/`, which are shared under the same licence. Each item's `source` field links the wiki page it came from.

The wiki declares its content [CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/). Its [Licensing page](https://wiki.warframe.com/w/WARFRAME_Wiki:Licensing) names CC BY-SA in its text but links the NonCommercial licence, so we follow the stricter one. **The files above, and the library derived from them, are shared under CC BY-NC-SA 3.0:**

- **Attribution:** credit the Warframe Wiki and its contributors, and link the licence.
- **NonCommercial:** no paid access to them, or to a product built on them.
- **ShareAlike:** changes to them go out under the same licence.

The in-game readings in `tests/golden/` are the project's own. Each one records who took it.

## What ships where

| Source                                                                                                             | Licence                                                                         | Decision                                                                                                                                   |
| ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| [Warframe Wiki](https://wiki.warframe.com) data modules and pages                                                  | CC BY-NC-SA 3.0 (declared by the site)                                          | Saved in the repo and bundled in the app as the library, with this notice and the app's credits line                                       |
| The guides (`packages/app/src/guides/content/`)                                                                    | CC BY-NC-SA 3.0, as they draw on the wiki                                       | In the repo, and served as the pages under `/guides`, each naming its sources                                                              |
| [WFCD `warframe-items`](https://github.com/WFCD/warframe-items)                                                    | MIT                                                                             | Not used. If adopted, it ships in the repo with its MIT notice added here                                                                  |
| [`warframe-public-export-plus`](https://github.com/calamity-inc/warframe-public-export-plus)                       | MIT                                                                             | Not used. Same rule as WFCD                                                                                                                |
| DE's Public Export                                                                                                 | No licence given; DE's [content policy](https://www.warframe.com/contentpolicy) | Not used, and not bundled. If needed, the user's browser fetches it, so the repo holds none of DE's files                                  |
| warframe.com patch notes                                                                                           | DE's                                                                            | Cited by link for what changed, never copied                                                                                               |
| [Saira](https://fonts.google.com/specimen/Saira) and Saira Semi Condensed, via Fontsource                          | SIL Open Font License 1.1                                                       | Bundled in the app; the licence ships in the `@fontsource` packages                                                                        |
| [Tesseract.js](https://github.com/naptha/tesseract.js) and its engine, `tesseract.js-core`                         | Apache-2.0                                                                      | Bundled in the app and fetched only when a screenshot is read, which never leaves the browser (ABA-110); the licence ships in the packages |
| Tesseract's English data, from [tessdata](https://github.com/tesseract-ocr/tessdata), via `@tesseract.js-data/eng` | Apache-2.0 (the package MIT)                                                    | Bundled the same way                                                                                                                       |
| The app's logo, the sliced A, and its icons and link preview in `packages/app/public/`                             | The project's own, MIT like the code                                            | Bundled in the app: the header's mark (`packages/app/src/ui/Logo/`), the favicon and the home screen icons (ABA-327)                       |
| Other game images, icons and logos                                                                                 | DE's                                                                            | None ship. A decision of their own comes before any does                                                                                   |
| Polarity marks: the wiki's `Madurai_Pol.svg` and the other `*_Pol.svg` files                                       | DE's, under its [content policy](https://www.warframe.com/contentpolicy)        | Bundled in the app as path data (`packages/app/src/mods/polarityGlyphs.ts`), credited in the footer (ABA-219)                              |
| Damage type marks: the wiki's `DmgHeatSmall64.png` and the other `Dmg*Small64.png` files                           | DE's, under its [content policy](https://www.warframe.com/contentpolicy)        | Bundled in the app as the wiki's PNG files (`packages/app/src/damage/icons/`), credited in the footer (ABA-236)                            |
| A player's screenshots of the game: five of the arsenal, five of rivens' cards                                     | DE's, under its [content policy](https://www.warframe.com/contentpolicy)        | In the repo alone, for the test that reads them (`tests/e2e/screenshots/`); none ships in the app (ABA-354)                                |

## DE's content policy

The project follows Digital Extremes' [content policy](https://www.warframe.com/contentpolicy), which lets fan projects use the game's art without charge for access. That covers the polarity marks (decided 2026-12-10, ABA-219) and the damage type marks (decided 2026-12-10, ABA-236), the only art of DE's that ships, and the screenshots in `tests/e2e/screenshots/` (decided 2026-12-20, ABA-354), which only a test reads. They are DE's, not the wiki's, so CC BY-NC-SA doesn't cover them, and the MIT licence doesn't either:

- **Non-commercial:** no charge for access.
- **Ads:** passive ads at most, if ever.
- **Logos:** no Warframe or Digital Extremes logos.
- **Name:** no DE trademark in the product's name. Descriptions say "a damage calculator for Warframe".

## In the app

The app shows this credits line in its footer, on every screen (the UI phase builds it):

> Game data from the [Warframe Wiki](https://wiki.warframe.com) ([CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/)). Polarity and damage type marks © Digital Extremes. A fan project, not affiliated with Digital Extremes.
