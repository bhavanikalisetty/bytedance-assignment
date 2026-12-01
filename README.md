# Takecraft · AI Hunter

[Open the studio](https://bytedance-assignment-bhavani.vercel.app) · [Director’s moodboard](https://bytedance-assignment-bhavani.vercel.app/moodboard)

Takecraft opens on a film brief. The [moodboard](https://bytedance-assignment-bhavani.vercel.app/moodboard) contains the 35-second trailer, treatment and original references. The [making-of](https://bytedance-assignment-bhavani.vercel.app/making-of) covers the opening tests, three shot repairs, sound mix and production log. [Open the AI Hunter shot list](https://bytedance-assignment-bhavani.vercel.app/?example=pier-nine) to make an editable copy with selected continuity frames in your browser.

## Run locally

Use Node 22 or later. Run `npm ci`, then `npm run dev`. Run `npm test` and `npm run build` for release checks. Vercel serves the Vite site and the server function in `api/studio.js`.

## Make a film

1. Enter a concept, aspect ratio and runtime on the home page, then select **Create project**. Use **Brief** to add the look, sound and continuity rules. In the workspace mood board, add inspiration images or ask the director to research references when planning the cut.
2. In the AI Hunter example, open **By a heel**, the text-only pilot. Expand **Model prompt and references** for the Seedream color key. **Generate take → Text only** tries a Seedance motion interpretation. The illustrated study in the interface and the publisher thumbnails are display elements. Neither is attached to generation requests.
3. Review each output. An approved Seedream key or a saved frame from a Seedance take can become a continuity reference. For files generated outside the studio, choose the provider when importing a take or editing an uploaded image, then approve the image before assigning it. Public reference links and ordinary uploads remain inspiration in AI Hunter.
4. Compare takes, record what missed, select a pilot and approve it for a batch. Independent shots run two at a time. A shot with an earlier take assigned as a dependency waits for the selected parent. The notebook records prompts, attempts, review decisions, generated media and work sessions.
5. In Sound, use the cue sheet to place voice, Foley and a full mix. Import a licensed Suno track if needed. Export the complete H.264/AAC film in the browser after selecting the takes. Export the project package to move your local media and decisions to another browser.

## Update the moodboard

The public board pairs the source images with the director’s decisions. The finished film and its stills live in `public/pier-nine/`. **Pin to board** adds a saved Seedream image or Seedance take to the local preview on this device. Use **Mood board → Export board selections** to download the reviewed set. To publish that set for everyone, run:

```sh
python3 scripts/apply-board.py /path/to/ai-hunter-board.zip
```

Review and commit the files under `public/board/`, then deploy. The release contains selected media, titles and provider names. Project notes, keys and signed provider URLs stay outside it.

## Connections

Visitors can use their own provider keys in Connections. Keys stay in tab memory until refresh and are sent to the server only for the selected provider. OpenAI Responses plans and reviews shots, Seedream creates stills, Seedance generates footage and ElevenLabs supplies audio. Keys for an individually operated studio can also be configured server-side with an access code. Keep the assignment credential in the private production workspace. Browser data lives in IndexedDB and each visitor starts with a separate copy.
