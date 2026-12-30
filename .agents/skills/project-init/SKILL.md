---
name: project-init
description: Create a new standalone browser prototype in this repository with npm, strict TypeScript and Vite. Use for new projects or InitProject requests.
---

# Project Init

## Choose a safe directory

Use the supplied name. If missing, ask "What should the new project directory be called?" before creating files or installing packages. Trim whitespace, replace each run of whitespace with a hyphen, and report any normalization.

Require one Windows directory segment directly under the repository root. Reject an empty name, `.`, `..`, control characters, `< > : " / \ | ? *`, a trailing period or space, and device names (case-insensitive `CON`, `PRN`, `AUX`, `NUL`, `COM1`–`COM9` and `LPT1`–`LPT9`, including extensions). Use literal paths and fail if any entry already exists there. Ask for a different name if invalid or taken. Never interpolate user input into shell code.

## Create the prototype

Create the directory without overwriting anything. Run project commands inside it. Use npm unless the user chooses another package manager. Leave other projects, global tooling and the root lockfile untouched.

1. Check Node and npm versions. Prefer a current patched Node.js LTS compatible with both tools. Record the chosen version in `.nvmrc`.
2. Run `npm init -y`. Set `"private": true` and `"type": "module"`. Remove the generated CommonJS entry and placeholder test. Add a project `.gitignore` for `node_modules/`, `dist/` and local environment files. Check that the ignore file itself is trackable. This repository's root ignore rules may need a project-specific exception.
3. Install stable releases with `npm install --save-dev --save-exact --ignore-scripts typescript@latest vite@latest`. Keep the project-local `package-lock.json`. Check engine warnings and audit findings before handing off.
4. Use these scripts. Vite serves `dist/` for local previews. Keep the servers on loopback unless the user requests network access.

   ```json
   {
     "dev": "vite --host 127.0.0.1",
     "build": "tsc --noEmit && vite build",
     "preview": "vite preview --host 127.0.0.1",
     "serve": "vite preview --host 127.0.0.1 --port 1234 --strictPort"
   }
   ```

5. Create a minimal responsive welcome screen without a framework. Load `/src/main.ts` as a module from `index.html`. Import `./style.css` in `src/main.ts` and render the name as text. Configure `tsconfig.json` for strict ES2022 browser code, DOM libraries, ES modules, bundler module resolution, `vite/client` types and `noEmit`.

## Verify and hand off

Run `npm ci --ignore-scripts`, `npm run build` and `npm audit`. Smoke-test the built page with `npm run serve`. Stop any servers you started unless the user asked for a running preview. Never edit generated output by hand.

Preserve a partial scaffold if setup fails. Report any unresolved failures, the directory, tool versions, verification results and how to use `npm run dev` and `npm run serve` after building.
