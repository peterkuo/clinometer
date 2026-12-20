# webClinometer

[Open webClinometer](https://peterkuo.github.io/webClinometer/) · [Try the simulator](https://peterkuo.github.io/webClinometer/?demo=1) · [Standalone HTML](https://peterkuo.github.io/webClinometer/offline.html) · [Browse all apps](https://peterkuo.github.io/webApps/)

Browser tabs check for a newer release each time you open or reload the page. Installed apps keep a separate cached version. Use **? → Check for updates and install** inside the installed app to upgrade it. The new version takes effect on the next launch. Clearing site data removes the installed copy. Save the offline HTML first to keep this version. Saved files never update themselves.

A pocket bubble level for iPhone, iPad, Android phones and Android tablets.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/webClinometer/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input and actions. Local previews, offline launches and downloaded files skip counting.

## Measure a surface

Open the page over HTTPS. If **Enable motion** appears, tap it and grant motion access. Wait for the bubble to settle.

- Lay the device face up on a table for a circular level. Rest an edge on a shelf for a tube level. The view switches automatically. The tube measures the edge nearest horizontal.
- The bubble moves to the high side. Lower that side or raise the opposite side. The number shows the magnitude of the tilt in degrees. **Level** means within 0.3° of horizontal.
- Use **Set zero** on a slope to compare another surface. Keep the same edge and heading. **Reset zero** returns to horizontal. Changing the measuring face or reloading clears the reference.
- Use **Hold** to read the angle after picking up the device. Tap **Resume** to measure again.

This is for approximate checks. Display resolution is 0.1°. Accuracy depends on the sensor and how the device rests on the surface. Watch for a raised camera or uneven case.

## Simulation and privacy

If the browser cannot supply readings, check motion permissions or try **Simulation**. Drag the bubble, tap the center or focus the dial and use the arrow keys and Home. Simulation uses synthetic values. Use **? → Retry sensor** to return to measurement.

The globe menu offers 18 languages. Automatic uses the browser’s primary language or English if unsupported. A link such as `?lang=zh-TW` overrides the saved language for that visit. Only the language preference is stored locally. Sensor data stays in memory. The app requires no account or external assets. [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection) logs IP addresses for hosting security.

## Offline use

- **iPhone and iPad** — In Safari, choose Share → Add to Home Screen → Add.
- **Android phones and tablets** — In Chrome, open the ⋮ menu and choose Install or Add to Home screen. Follow the prompts.

Open the installed app once online to cache it.

With the website focused, use **Ctrl+S**, **⌘S** or **? → Download offline HTML**. Open the saved `webClinometer.html` in a browser with JavaScript enabled. The file includes all translations and the MIT license. Download again for updates. Local file viewers and browsers may restrict motion access. If that happens, use the installed app or HTTPS site.

## Development

The suggested Home Screen name follows the current interface language. Run `node tools/offline.mjs` after editing `tools/directory-names.json` or the base manifest. Keep `home-names.js`, all 18 manifests and the offline HTML together.

Use Node.js 22.15+ or 24+ and Git. Run from the project root.

```sh
node tools/offline.mjs
node --test tools/verify.mjs
node tools/preview.mjs 47952
```

Open [the local preview](http://127.0.0.1:47952/). Use a new port for a fresh service worker cache. Run `node tools/icons.mjs` only to regenerate the three PNGs. Rebuild and commit `offline.html` with each source change.

GitHub Pages serves the root of the main branch of [peterkuo/webClinometer](https://github.com/peterkuo/webClinometer). Publish only after authorization. Run `node tools/publish.mjs` on clean main with the confirmed origin. Verify the deployment, live version, actual measurements and new download separately.

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Rights and sources](docs/RIGHTS.md) · [Handoff](docs/HANDOFF.md)

## Version history

Open Help (?) and expand **Version history** while online to open a previous release in a new tab or download its standalone HTML. The three latest older releases appear first. Saved settings stay separate. Older builds are fixed and do not get updates. For a confirmed release, run `node tools/publish.mjs` on a clean main branch after verifying the previous deployment. The publisher archives that release before incrementing the version. See [handoff](docs/HISTORY.md).
