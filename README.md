<img width="1280" height="720" alt="greenhouseCMS1" src="https://github.com/user-attachments/assets/97654b7a-8cb0-4841-a6ba-beae0b02ca18" />
<br>
<img width="1280" height="720" alt="greenhouseCMS2" src="https://github.com/user-attachments/assets/6d457f1e-0d34-4526-8b11-4aa8e37085b7" />
<br>
<img width="1280" height="720" alt="greenhouseCMS3" src="https://github.com/user-attachments/assets/a86e1802-6ea7-43c6-836f-a6bf378eff7f" />

## Running on Umbrel OS

This repo is also an Umbrel Community App Store (`umbrel-app-store.yml` + `totdy-greenhousecms/`).

**Publish images (once per release)**

1. Push a version tag; GitHub Actions builds and pushes `ghcr.io/totdy/greenhousecms-backend` and `-frontend` (amd64 + arm64):
   ```bash
   git tag v0.1.0 && git push origin v0.1.0
   ```
2. First time only: on GitHub → your profile → *Packages*, open each `greenhousecms-*` package → *Package settings* → *Change visibility* → **Public** (Umbrel can't pull private images).

**Install on Umbrel**

1. Umbrel UI → *App Store* → `⋯` (top right) → *Community App Stores*.
2. Add `https://github.com/totdy/GreenhouseCMS` and open the store.
3. Install **GreenhouseCMS**. It opens at `http://umbrel.local:3355`, behind your Umbrel login.

Data lives in `~/umbrel/app-data/totdy-greenhousecms/data/greenhouse.db` on the Umbrel.

**Releasing an update**: bump `version` in `totdy-greenhousecms/umbrel-app.yml` and both image tags in `totdy-greenhousecms/docker-compose.yml`, commit, then push the matching `vX.Y.Z` tag. Umbrel shows the update once the images exist.
