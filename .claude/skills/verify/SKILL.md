---
name: verify
description: Run uniPEQ for real and watch a change work, beyond the specs passing. Use before calling a UI or device-flow change done, or when asked to verify, try out or screenshot the app.
---

# Verify a change in the running app

`bash scripts/check.sh` says the specs pass. This says the change works when a person uses it.

1. Start the dev server in the background and wait for it to answer:

   ```sh
   npm run dev -- --port 5173 --strictPort
   ```

   The app is at `http://localhost:5173`. There is no backend and nothing else to start.

2. Drive it in a browser. If no browser tool is available, write a short Playwright script (Chromium
   is already installed for the component specs) outside the repo's `src/`, and don't commit it.

3. Connect the demo device with **Try the demo device** on the EQ tab. It is a simulated USB DAC that goes through the real
   bridge, fit and push code, and it keeps what was written until the page reloads. Real USB or
   Bluetooth hardware can't be reached from a cloud session: say so instead of guessing.

4. Walk the change the way a user would, at both layouts: desktop (1280×800) and phone (414×896).
   Look at the thing itself. A change to a write should be read back from the demo device after a
   disconnect and reconnect.

5. Check the browser console for errors and warnings that the change introduced.

6. Stop the dev server you started.

Report what you did and saw: the steps, the layout, a screenshot path if you took one, and anything
you couldn't check (real hardware, the Android build, another locale). "Specs pass" is not a report
from this skill.

Android: the web layer is the same code. `npm run android:sync:debug` followed by
`./gradlew assembleDebug` in `android/` proves the APK still builds, which CI's android job also
does. Don't run `npm run android:release` or anything under "release".
