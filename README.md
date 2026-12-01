# ByteDance × Bhavani · AI Hunter

[Watch the film](https://bytedance-assignment-bhavani.vercel.app/ai-film) · [Video walkthrough](https://bytedance-assignment-bhavani.vercel.app/making-of/walkthrough) · [Open the workflow builder](https://bytedance-assignment-bhavani.vercel.app/create) · [Director’s moodboard](https://bytedance-assignment-bhavani.vercel.app/moodboard)

The builder opens on a film brief. The [AI Hunter project](https://bytedance-assignment-bhavani.vercel.app/project/ai-hunter) includes the final trailer, ten playable sequences, original prompts and the controls used for each shot. The [moodboard](https://bytedance-assignment-bhavani.vercel.app/moodboard) contains the 35-second trailer, treatment and original references. The [making-of](https://bytedance-assignment-bhavani.vercel.app/making-of) covers the opening tests, three shot repairs, sound mix and production log. [Open the AI Hunter shot list](https://bytedance-assignment-bhavani.vercel.app/create?example=ai-hunter-heist) to make an editable copy with selected continuity frames in your browser.

## Run locally

Use Node 22 or later. Run `npm ci`, then `npm run dev`. Run `npm test` and `npm run build` for release checks. Vercel serves the Vite site and the server function in `api/studio.js`.

## Make a film

1. Enter a concept, aspect ratio and runtime on the home page, then select **Create project**. Use **Attach images or videos** under the brief, or add more in the project’s **Mood board** tab. Files stay in this browser and travel with an exported project package. The planner uses up to four visual references and samples a still from each selected clip. Use **Add recorded clips** for footage you want in the cut. The planner can assign a clip to a shot, or you can select it and set its in point yourself. Use **Brief** to add the look, sound and continuity rules. In the workspace mood board, add inspiration images or ask the director to research references when planning the cut.
2. Open the AI Hunter shot list to work from its ten sequences. Each sequence links to the corresponding edit and original prompt. To test a new shot, use **Generate take** and select text only or an approved reference. **Generate Seedream key** makes a still to guide a later Seedance take.
3. Review each output. An approved Seedream key or a saved frame from a Seedance take can become a continuity reference. For files generated outside the studio, choose the provider when importing a take or editing an uploaded image, then approve the image before assigning it. Public reference links and ordinary uploads remain inspiration in AI Hunter.
4. Compare takes, record what missed, select a pilot and approve it for a batch. Independent shots run two at a time. A shot with an earlier take assigned as a dependency waits for the selected parent. The notebook records prompts, attempts, review decisions, generated media and work sessions.
5. In Sound, use the cue sheet to place voice, Foley and a full mix. Import a Suno export or add a direct audio file URL. Set the gain, trim the source or align a music hit to a cut. Music can duck under recorded audio and voice. Export the H.264/AAC film after selecting the takes. The Notebook builds a making-of note from the edit and keeps any narration you already drafted. Export the project package to move your local media and decisions to another browser.

## Update the moodboard

The public board pairs the source images with the director’s decisions. The finished film and its stills live in `public/pier-nine/`. **Pin to board** adds a saved Seedream image or Seedance take to the local preview on this device. Use **Mood board → Export board selections** to download the reviewed set. To publish that set for everyone, run:

```sh
python3 scripts/apply-board.py /path/to/ai-hunter-board.zip
```

Review and commit the files under `public/board/`, then deploy. The release contains selected media, titles and provider names. Project notes, keys and signed provider URLs stay outside it.

## Connections

Visitors can use their own provider keys in Connections. Keys stay in tab memory until refresh and are sent to the server only for the selected provider. OpenAI Responses plans and reviews shots, Seedream creates stills, Seedance generates footage and ElevenLabs supplies audio. Provider calls require a key from the visitor’s Connections panel. Browser data lives in IndexedDB and each visitor starts with a separate copy.
