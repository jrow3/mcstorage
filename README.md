# mcstorage

Self-hosted persistence for the **Storage Room Master Plan** drag-and-drop planner.

The Claude artifact can't reach your server (its sandbox blocks all outbound network
calls), so this hosts the same page on your own box. Served under
`jrow3.com/mcstorage/`, the page saves its layout to a small Node endpoint here, so your
arrangement persists across refreshes, browsers, and devices.

- `public/index.html` — the whole planner (the Claude version + a `window.MCSTORAGE` flag that turns on server sync)
- `server.js` — Express: serves the page, plus `GET /api` (open read) and `POST /api` (password-guarded write)
- Layout is stored as one JSON file (`data/layout.json`).

## Config (environment variables)

| Var              | Default              | Purpose                                            |
|------------------|----------------------|----------------------------------------------------|
| `MCSTORAGE_PASS` | *(none)*             | **Required.** Save password. Until set, saving is refused. |
| `PORT`           | `8087`               | Listen port.                                       |
| `MCSTORAGE_FILE` | `./data/layout.json` | Where the layout is stored.                        |

## Run with Docker (matches the jr3-server setup)

```bash
cd ~/mcstorage                      # after copying this folder to the server
docker build -t mcstorage .
docker run -d --name mcstorage --restart unless-stopped \
  -p 8087:8087 \
  -e MCSTORAGE_PASS='pick-a-strong-password' \
  -v mcstorage-data:/app/data \
  mcstorage
```

The named volume `mcstorage-data` keeps `layout.json` across container rebuilds.

## Or run with Node / pm2

```bash
npm install
MCSTORAGE_PASS='pick-a-strong-password' node server.js
# or:  MCSTORAGE_PASS=... pm2 start server.js --name mcstorage
```

## Expose it at jrow3.com/mcstorage/

Point your reverse proxy's `/mcstorage/` path at the container. **Keep the trailing
slashes** — the page loads its API from a relative `api` path, so it must be served from a
URL ending in `/`.

**nginx**

```nginx
location = /mcstorage { return 301 /mcstorage/; }
location /mcstorage/ {
    proxy_pass http://127.0.0.1:8087/;   # trailing slash strips the /mcstorage/ prefix
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

**Caddy**

```
handle_path /mcstorage/* {
    reverse_proxy 127.0.0.1:8087
}
redir /mcstorage /mcstorage/
```

Then open `https://jrow3.com/mcstorage/`.

## Using it

- Anyone can **view** the layout. To **edit + save**, click **Edit layout**, type the
  password into the **save password** box in the toolbar, and make changes — each change
  syncs to the server (the status pill shows **✓ Saved to server**). The password is
  remembered in that browser.
- If the server is ever unreachable, edits still save to the browser (`localStorage`) so
  nothing is lost; they sync up again on the next successful save.
- **Reset** restores the original layout locally; save once to push that to the server.

## Notes

- The password travels in the `x-mcstorage-pass` header, so serve this over HTTPS
  (which jrow3.com already terminates).
- Single shared layout — everyone with the password edits the same one. That fits a
  personal base; per-user layouts would need auth + a keyed store.
