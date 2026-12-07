<img width="1280" height="720" alt="greenhouseCMS1" src="https://github.com/user-attachments/assets/97654b7a-8cb0-4841-a6ba-beae0b02ca18" />
<br>
<img width="1280" height="720" alt="greenhouseCMS2" src="https://github.com/user-attachments/assets/6d457f1e-0d34-4526-8b11-4aa8e37085b7" />
<br>
<img width="1280" height="720" alt="greenhouseCMS3" src="https://github.com/user-attachments/assets/a86e1802-6ea7-43c6-836f-a6bf378eff7f" />

## Docker images

Pushing a version tag builds both images for amd64 and arm64 and publishes them to GitHub Container Registry as `ghcr.io/totdy/greenhousecms-backend` and `ghcr.io/totdy/greenhousecms-frontend` (`:X.Y.Z` and `:latest`):

```bash
git tag v0.2.0 && git push origin v0.2.0
```

The frontend image serves the app on port 3000 and proxies `/api/` to a container named `backend` on port 8000. The backend keeps its SQLite database in `/app/data`.
