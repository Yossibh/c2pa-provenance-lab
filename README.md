# Image Provenance Lab

Explore four versions of an original synthetic ridge illustration. Each selection runs a real C2PA reader in the browser. Select “Active-manifest evidence” to see the validation codes behind the report.

## Run

With Node 24, npm and Python 3 installed, run **`npm start`** in the source directory. Open <http://127.0.0.1:4173/c2pa-provenance-lab/>. The first install downloads dependencies. The production ZIP needs only a static HTTP server: extract the ZIP, enter the directory containing index.html and run `python3 -m http.server 8000 --bind 127.0.0.1`. Open <http://127.0.0.1:8000/>. ES modules and WASM require HTTP or HTTPS.

## Compare

| JPEG | Embedded | Byte binding | Claim signature | Local trust | Asserted ingredients |
|---|---|---|---|---|---|
| Signed original | Present | Matches | Valid | Untrusted | None |
| Ordinary re-export | Absent | Unavailable | Unavailable | Unavailable | Unavailable |
| Changed bytes | Present | Mismatch | Valid | Untrusted | None |
| Signed crop | Present | Matches | Valid | Untrusted | Original as parent |

The changed sample alters one JPEG density byte outside the embedded manifest. The displayed pixels stay the same. The claim still carries its original signature while the checked byte range differs. Re-encoding pixels into a new JPEG drops the embedded manifest. The crop has its own claim, signature and binding.

## Implementation and limits

Vite emits relative asset URLs. The pinned @contentauth/c2pa-web 0.17.3 SDK starts a worker using a same-origin WASM binary from @contentauth/c2pa-wasm 0.15.3. Each inspection constructs a Reader with an explicit Context, reads the active manifest and frees the reader. UI states come from its validation results. Missing or unsupported codes yield Unknown. A missing manifest makes its checks unavailable. Ingredient titles and relationships are signer assertions. The raw codes cover the active manifest only. This interface maps JPEG data hashes and selected signature and trust codes; it is not a general C2PA conformance validator.

Trust checking is enabled with no custom anchors. The fixture issuer “Provenance Lab Demo Issuer” is private to the exercise. Remote-manifest resolution and OCSP fetch are disabled. Current revocation status and public trust-list membership are outside the scope of the report. The page has no backend, CDN, telemetry, web fonts, persistent storage or file upload endpoint. CSP restricts connections to local origin and blob URLs. Local selection reads up to 16 MiB in memory and does not decode user-supplied image pixels for a preview. The size cap bounds input bytes but is not a guarantee against malformed data, parser bugs, or resource exhaustion. Use a current browser. A reload requires the static host, and the host can log normal requests for page assets and examples. The browser never establishes the truth of a depicted scene.

## Build and verify

```sh
npm ci
npm run build
npx playwright install chromium
npm test
```

Set CHROMIUM to the path of an existing Chromium executable to test that browser instead. Tests start their own loopback server on port 4173 and exercise the production repository subpath. They cover the four fixtures, offline local inspection and network requests, rejected inputs and request origins. Stop the local server before running tests. GitHub Actions runs the production build and browser tests for pull requests and main. To deploy, select GitHub Actions in Settings → Pages. Only main can deploy. Hosting was tested locally under the repository path.

## Fixture reproduction and independent audit

The canonical signed material is public evidence from an ephemeral demo key pair. The two files under scripts/signed-evidence contain only the embedded JPEG APP11 segments of these fixed studies. With Pillow 13.0.0 and a compatible libjpeg encoder, **`python3 scripts/reproduce.py`** redraws the art, rebuilds all four JPEGs and checks every byte against the canonical SHA-256 file before writing. The included fixtures work without Python imaging tools.

To perform *fresh signing*, install OpenSSL and the official Linux x86-64 c2patool 0.27.23 release or an equivalent pinned build on PATH. The tested release archive SHA-256 is 7b8a09f85eeb4c8fe96ce00ffb6985209ebbb05fc39d6c13224a8b33547ba2a4. Run in a disposable source copy:

```sh
python3 scripts/fixtures.py
python3 scripts/audit.py
```

Fresh signing generates temporary demo certificates and keys, signs the original and signs a crop with the original as parent. Keys are deleted when the temporary directory closes normally. Fresh keys, claim IDs and signatures produce different signed bytes. The audit checks the exact active parent identifier and validation codes. Run the audit alone to check the distributed fixtures. Run reproduce.py to restore canonical bytes.

## Licensing and references

Original code and synthetic fixtures are under the MIT license. The author drew the landscape procedurally. The package lock records exact dependencies and integrity digests. Production SDK packages carry Adobe’s MIT license; bundled notices accompany the static output in notices/. Vite and Playwright are build and test tooling. The CLI, OpenSSL, Pillow and Chromium are external tools and are not redistributed.

- [First-party browser SDK and API](https://github.com/contentauth/c2pa-js/blob/main/packages/c2pa-web/README.md)
- [CLI signing documentation](https://github.com/contentauth/c2patool/blob/main/docs/signing.md)
- [Pinned CLI release](https://github.com/contentauth/c2pa-rs/releases/tag/c2patool-v0.27.23)
- [C2PA 2.5 specification](https://spec.c2pa.org/specifications/specifications/2.5/specs/C2PA_Specification.html)
- [Reader settings](https://opensource.contentauthenticity.org/docs/manifest/json-ref/settings-schema/)
- [Vite and GitHub Pages](https://vite.dev/guide/static-deploy.html#github-pages)
