<img width="1149" height="824" alt="Captura de ecrã 2026-12-29, às 00 09 46" src="https://github.com/user-attachments/assets/6e0614a3-215b-42fb-98c2-5a64e0ad92d0" />
<br>
<img width="1150" height="826" alt="Captura de ecrã 2026-12-29, às 00 11 43" src="https://github.com/user-attachments/assets/a14a9b9f-8606-486a-960a-3011b0bcd1e7" />
<br>
<img width="1101" height="824" alt="Captura de ecrã 2026-12-29, às 00 14 34" src="https://github.com/user-attachments/assets/0389c0d5-cdc1-4fcb-8fb7-c659a8d12044" />


## Docker images

Pushing a version tag builds both images for amd64 and arm64 and publishes them to GitHub Container Registry as `ghcr.io/totdy/greenhousecms-backend` and `ghcr.io/totdy/greenhousecms-frontend` (`:X.Y.Z` and `:latest`):

```bash
git tag v0.2.0 && git push origin v0.2.0
```

The frontend image serves the app on port 3000 and proxies `/api/` to a container named `backend` on port 8000. The backend keeps its SQLite database in `/app/data`.
