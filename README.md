# 热爱生活，知足常乐！

Interactive tentacle canvas with a Liquid Glass HUD.

Cloudflare Pages serves the repository root as a static site (`build_command` empty). The committed `index.html` and `assets/` are the production files.

To rebuild after source changes:

```bash
npm install
npm run build
```

Source lives in `src/`, `index.dev.html`, and `js/tentacles.js`. Liquid Glass components in `src/components/liquid-glass/` are copied verbatim from [bilalgursen/liquid-glass](https://github.com/bilalgursen/liquid-glass) (MIT).
