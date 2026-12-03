# Indonesian voice options (researched 3 Dec 2026)

| Option | What it is | Commercial use | Runs on | Notes |
|---|---|---|---|---|
| **Laras TTS** (github.com/saimskywalker/laras-tts) | Production layer over the community *pocket-tts-indonesian* model; Indonesian-first; **voice cloning from a 10–15 s reference** | Code MIT/Apache-2.0; weights **CC-BY-4.0** (commercial OK **with attribution**: "Pocket TTS Indonesian oleh anak10thn, CC-BY-4.0" + link) | **CPU** (±14–19 s per request on 4 vCPU per its README), M1 fine | Best fit for us: clone Ingrid's voice + consenting voice actors; works here without a GPU |
| **Chatterbox TTS Indonesian** (model grandhigh/Chatterbox-TTS-Indonesian; app github.com/Muzhaka/Chatterbox-TTS-Indonesian) | Fine-tune of Resemble's Chatterbox; Indonesian TTS + zero-shot cloning | Model listed as **Apache-2.0** (check the dataset terms on the model card) | GPU recommended, CPU slow; model ~5.3 GB | Chatterbox has an emotion/exaggeration control, useful for drama |
| **Libra-TTS** (Ekam/Libra-TTS, released 19 Nov 2026) | 0.3B multilingual "voice acting" model, 16 languages incl. Indonesian | Apache-2.0 (per a blog; verify on the model card) | small, CPU-friendly | Unverified quality and cloning |
| Meta MMS-TTS (facebook/mms-tts-ind) | Indonesian VITS | **CC-BY-NC 4.0 — non-commercial** | CPU | Not usable for a monetized channel |
| Piper id_ID-news_tts | Indonesian VITS voice | Marked **non-commercial** | CPU | Not usable |
| Edge TTS (unofficial) | Microsoft voices via an unofficial endpoint | Unclear terms | network | Avoid |
| **Azure Speech (official)** | id-ID neural voices via the official API | Commercial OK | cloud API | Free tier 0.5M neural characters/month; paid rate to verify. Few Indonesian voices |
| **ElevenLabs** | Best emotional delivery; Indonesian supported; cloning on paid plans | Paid plans only (free plan is non-commercial) | cloud API | Starter ≈ $5–6/month per third-party guides (verify) |

## Recommendation
1. Test **Laras** first (CPU, cloning, commercial with attribution). If quality is good, record Ingrid + 2–3 consenting voices (15 s each) as the drama cast.
2. Test **Chatterbox Indonesian** on the M1 for scenes that need strong emotion.
3. Fallback for a hero character: ElevenLabs Starter.
Only clone voices of people who agreed, and tick YouTube's synthetic-content disclosure for cloned voices.
Testing needs Hugging Face reachable from the session (huggingface.co + its file CDN).
