# RepBook2

RepBook2 is a personal, offline workout log with a comic-book theme. It runs in a browser or from your iPhone Home Screen. It has its own database. Your original Repbook installation can keep running alongside it.

## Moving your original routines to RepBook2

1. Open the original Repbook on the device that has your latest data.
2. Choose **Settings → Export backup** and save the JSON file somewhere private, such as Files on your iPhone.
3. Install RepBook2 from a **new** GitHub Pages repository using steps 3 and 4 below. Open it from the new Home Screen icon.
4. In RepBook2, choose **Settings → Import backup**, select your original JSON file, and check the counts. Confirm **Replace data** to replace the data in RepBook2. This works with both Repbook v1 and RepBook2 backups.

Importing a backup is a one-time copy. The two apps and devices save changes independently. Keep your private files out of GitHub.

## Using the workout tools

- **Workout** lets you start from a blank session, make a reusable routine, or select a template. The 12 templates are editable exercise lists. Choose **Folders** to make a folder, then assign it from the routine editor. Choose a weekday to show a routine under **Today**.
- **Exercises** has 298 built-in entries with equipment and muscle filters. Add custom entries and use **Details** to see previous sets or pin a note.
- Tap the **set number** to choose a normal, warm-up, drop, or failure set. Use **Superset** to link exercises by a shared label. Choose a tracking mode for reps, assistance, time, or distance. You can edit workout names and notes, and use a stopwatch for timed sets.
- **Warm-up** uses the reference weight, percentages, and repetitions you enter. **Plates** calculates a loading combination using the bar and plate sizes you enter. It assumes matching plates on each side and shows any remaining difference.
- **History** includes a calendar, search, editing, repeating, saving a workout as a routine, sharing a summary, and a quick past-workout entry form with up to one exercise.
- **Progress** shows workout totals, volume, set distribution by primary muscle, exercise records, and optional measurement entries. Volume uses the logged weight times repetitions for weighted sets. Warm-up sets are excluded from personal records and muscle set counts. Estimated 1RM is a calculation from logged sets of up to ten reps.
- **Settings** lets you choose kg or lb, toggle effort ratings (RPE), adjust timer preferences, and export JSON or CSV. JSON is the full backup. CSV files are for spreadsheets.

This release is a standalone web app. It has no accounts, social features, cloud sync, watch apps, Health or Strava connections, native widgets, trainer service, or exercise videos.

## 1. Run it on Windows

1. Extract the ZIP if you downloaded it. Open the `RepBook2` folder. You should see `index.html` and this README.
2. If you need Python, install it from [python.org](https://www.python.org/downloads/windows/). In File Explorer, click the address bar while inside the `RepBook2` folder, type `powershell`, and press Enter.
3. Paste the command below into PowerShell. If Windows cannot find `py`, replace it with `python`.

   ```powershell
   py serve.py
   ```

4. Open [http://localhost:8001](http://localhost:8001/) in Edge or Chrome. Wait for **Offline ready**. To stop the local server, press **Ctrl+C** in PowerShell.

Use the same browser profile and URL every time you want to open the same saved log. A different port, hostname, or repository path has its own storage. The app uses a local web server for browser features such as the service worker. [MDN service worker guide](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers)

If you previously ran `py -m http.server` and the page is stuck on **Preparing offline access**, press **Ctrl+C** in that PowerShell window first. Then run `py serve.py` and reload the browser. The launcher serves JavaScript with the correct content type on Windows.

## 2. Test it in a browser

1. Under **Workout**, select **New routine**, name it, and add an exercise. Set reps, weight when applicable, and rest in seconds. The **Rest (sec)** column overrides that exercise's default for a single set. Leave the override empty to use the default. Enter 0 to skip rest for that set.
2. Select **Done**, then **Start workout**. Mark a set complete, adjust the rest timer, and try pausing and resuming it. Reload during the workout to confirm that the sets and timer are restored.
3. Select **Finish** and open the record in **History**. Finish works with incomplete sets. To stop recording and throw away the session, use **Discard workout** at the bottom of the workout screen.
4. In Edge or Chrome press **F12**. Select the phone/tablet icon and try a narrow screen. To check offline use, open **Network**, choose **Offline** in the connection dropdown, and reload after the app shows **Offline ready**. Test routine editing, set logging, and history again.

Routine and active workout edits save as you make them. Routine and library changes made after starting a workout do not alter that workout. A running workout continues counting time if you leave the screen. To stop counting time temporarily, use **Pause**. The rest timer has its own pause control.

## 3. Host it on GitHub Pages

1. Create a public GitHub repository for the app, for example `RepBook2`. Free branch-based GitHub Pages hosting works with a public repository. Upload only the app source. Keep your personal JSON backups out of the repository.
2. In the GitHub repository, choose **Add file → Upload files**. Upload the *contents* of the `RepBook2` folder to `main`, preserving the `assets` and `icons` folders. `index.html` should be at the top level beside `app.js`.
3. Open **Settings → Pages**. Under **Build and deployment**, choose **Deploy from a branch**, then select **main** and **/ (root)**. Select **Save**.
4. When deployment finishes, open the HTTPS address shown in **Settings → Pages**. It usually looks like `https://YOUR-NAME.github.io/RepBook2/`. Wait for **Offline ready**.

Deploying the source publishes the app. Records created on localhost stay in that browser until you move them with a JSON backup. [GitHub Pages publishing instructions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## 4. Install it on an iPhone

1. Open the deployed HTTPS address in **Safari** on your iPhone.
2. Tap **Share**, then **Add to Home Screen**. Enable **Open as Web App** if Safari shows that option, then tap **Add**.
3. Open RepBook2 from its new Home Screen icon while online and wait for **Offline ready**. For a final check, turn on Airplane Mode and verify Wi-Fi is off. Close and reopen the Home Screen app.
4. If you already logged data in another browser or device, export it there and import it from the Home Screen app.

The timer uses the clock to recalculate remaining rest after the phone wakes. The optional sound is for foreground use. [Apple's iPhone Home Screen instructions](https://support.apple.com/guide/iphone/bookmark-a-website-iph42ab2f3a7/ios)

## 5. Back up and restore data

- Open **Settings → Export backup**. Keep that JSON file somewhere you can find later, such as the Files app. Export from the browser or Home Screen app that contains your current log.
- To restore, open **Settings → Import backup**, select your file, review the summary, and confirm **Replace data**. The app validates the file first. Restore replaces the entire local log, including any unfinished workout.
- Back up regularly and before clearing website data, removing the Home Screen app, or switching devices. Data stored only in the browser can be removed by the browser or operating system.

## 6. Update the app without losing data

1. Export a backup.
2. Publish the new files to the same repository and URL. If you edit the code yourself, change the cache version in `sw.js` from `v1` to `v2`, or to the next unused version, when publishing. Add any new app files to the service worker's `files` list.
3. Once the new version is deployed, open the app while online so it can download the update. Close all open copies at that address, including the Home Screen app, and reopen it. If the old version is still present, repeat after deployment finishes and the new cache has downloaded.
4. Check your routines and history. Updates replace cached app files separately from your IndexedDB workout records.

## Source files

| File | Purpose |
| --- | --- |
| `index.html` and `styles.css` | App shell and responsive styles |
| `app.js` and `views.js` | Interactions, navigation, and screen templates |
| `catalog.js` and `progress.js` | Exercises, templates, reports, and calendar |
| `model.js` and `storage.js` | Backup validation, timers, and IndexedDB |
| `assets/` | Original comic artwork and offline Barlow Condensed and Space Grotesk fonts with their licenses |
| `manifest.webmanifest`, `sw.js`, and `icons/` | Home Screen installation and offline app files |
| `serve.py` | Local server for testing on Windows |
