# Vendored HeadTTS modules (BUD-04, ADR 0033)

These three files are copied unmodified from `@met4citizen/headtts` **1.4.0** (MIT, Mika Suominen;
see `LICENSE` in this folder): the English grapheme-to-phoneme front end Libero's voice worker uses.

- Package tarball: https://registry.npmjs.org/@met4citizen/headtts/-/headtts-1.4.0.tgz
- Tarball integrity (sha512): `qAz+aCFEnK4zFU3909WQPo75nEhYM7FpvtRqP/SVzfD9arBk2u+2bX6lx1KaendYw83kYdo+ACG3JpDvwkkPOQ==`
- Read in full before use on 2026-12-04.

| File | sha256 |
|---|---|
| `language.mjs` | `c65e360f94af979df0e2d9582419e5f4bb23231418daa38024e69f95963fdedf` |
| `language-en-us.mjs` | `18b2f18c874ad19ccf8bf27e29c61b4f7ae57ca0e56ebfcf50f7b1b286b4e928` |
| `utils.mjs` | `9f7cfc7df64314bd2f0e62538468fd02fd6d642dbeb224cc7bd5ce05e74e3207` |
| `LICENSE` | `d45d4192f4e7502846c6b01d743eddbff20b3752e4c350a88418f59e4587a60f` |

Why vendored and not installed: the package's `postinstall` (`mkdir -p -m 777 …`) fails under
Windows cmd, and its dependency `@huggingface/transformers` pulls `sharp` and `onnxruntime-node`
(291 MB) that a browser-only voice does not use. `src/companion/voice/headtts.test.ts` fails if a
file here changes. The `.d.mts` files are ours: types for the parts the worker calls.

The en-us pronouncing dictionary (CMUdict-derived, 2.8 MB) is not in the repo: `npm run
buddy:voices` takes it from the same tarball (sha512 checked) into the companion data folder.
