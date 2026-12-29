# Alish Basnet

[Live portfolio](https://aleesh0404.github.io/Portfolio/) · [Deployment runs](https://github.com/aleesh0404/Portfolio/actions/workflows/portfolio.yml)

A static portfolio with a pixel-art view of Kathmandu, a downloadable CV, and an interactive command line. The browser loads local HTML, CSS, JavaScript, fonts, and images. No backend is required.

## Terminal

Click **Terminal** or press **Ctrl+K** (⌘K on macOS). Press Escape to return to the page. The command line reads the public profile from the page. It never runs shell commands on the host.

| Command | Result |
| --- | --- |
| `help`, `all`, `whoami`, `neofetch` | Command guide, full profile, or introduction |
| `about`, `skills`, `projects`, `practice` | Background and technical work |
| `experience`, `education`, `training`, `personal` | Work, study, languages, and interests |
| `certificates`, `certs` | Download the original certificate PDFs |
| `contact`, `github`, `linkedin`, `cv` | Clickable contact links and CV |
| `ls`, `pwd`, `cd projects`, `cat nexus.txt`, `cd ..` | Browse the read-only virtual files |
| `history`, `clear`, `date`, `exit` | Session utilities |

Use Tab to complete a command or filename. Use the up and down arrows to revisit commands. History stays in memory until the page reloads.

## Preview and test

Open `index.html` directly, or use Node.js 24 and npm to test the production layout under the GitHub Pages path.

```sh
npm ci
npx playwright install chromium
npm test
npm start
```

Open [the local preview](http://127.0.0.1:4173/Portfolio/). Run `npm run build` after editing source files to regenerate `dist/`. To use installed Chrome, set `PLAYWRIGHT_CHANNEL` to `chrome` before testing.

For a local Nginx deployment, run `docker compose up --build -d` and open [port 8080](http://localhost:8080/).

## Publishing

The [GitHub Actions workflow](.github/workflows/portfolio.yml) builds the website, tests the browser features and accessibility with Playwright and axe, then checks the Nginx image. Pull requests targeting `main` run these checks. A successful push to `main` or a manual run on `main` also publishes the tested `dist/` artifact to GitHub Pages.

Set **Settings → Pages → Source** to **GitHub Actions** if recreating this repository. No private keys or custom deployment secrets are needed.

## Updating content

- Edit the portfolio in `index.html`. The terminal reads those sections in `terminal.js`.
- Replace `Alish-Basnet-CV.pdf` when updating the downloadable CV.
- Keep links to local resources relative so they resolve under `/Portfolio/`.
- Only public content belongs in `assets/`. The build copies that directory and the site entry files.
- Fonts are self-hosted with their licenses in `assets/fonts/`.
