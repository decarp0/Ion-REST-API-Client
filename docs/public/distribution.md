# Distribution

The client runs as a Vite development app with `npm run dev` and as a Tauri desktop app with `npm run desktop:dev`. Create platform installers with `npm run desktop:build`; the Tauri configuration targets macOS, Windows, and Linux.

Tauri development requires Rust and Cargo in addition to Node.js. On macOS, install the Xcode Command Line Tools and Rust toolchain before running the desktop command:

```bash
xcode-select --install
brew install rustup
echo 'export PATH="/opt/homebrew/opt/rustup/bin:$PATH"' >> ~/.zshrc
source ~/.zshrc
rustup toolchain install stable
rustup default stable
cargo --version
cd /path/to/rest-client-oss
npm run desktop:dev
```

If Homebrew is unavailable, install Rust using the official installer at <https://rustup.rs/>.

CI runs `npm ci`, `npm test`, and `npm run build` without secrets. Release packaging uses the Tauri GitHub Action on a platform matrix and publishes artifacts to a GitHub release or internal artifact repository. Version the npm package and Tauri configuration together.

Users can import a Collection directory or ZIP and Environment JSON files from the UI. In the Tauri desktop app, **Open Native Folder** enables Request edits to be written back to the Collection directory; browser mode remains export-only because regular file inputs are read-only. These resources remain separate and no hosted backend is required.
