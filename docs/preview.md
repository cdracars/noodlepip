# Try the learning preview

This is the S1/S2 microlearning preview. It is intended for testing the experience, not an App Store release or a claim of full Deepstash parity.

## Start

Use Node 24 and run `npm ci`, then `npm start`. Open the web address printed by Expo, or use a compatible SDK 58 Expo Go client. On the development machine the current preview server uses `http://localhost:8082`. Another device needs the machine's LAN address, not its own localhost.

For production-style offline testing, run `npm run export:web` and `npx expo serve --port 4173`. Visit `http://localhost:4173`, wait for Available offline, close old tabs if an update is waiting, then test without a network. Offline caching requires localhost or a dedicated HTTPS origin. Development mode does not install a service worker.

## Five-minute test

1. Open For You. Pick interests or choose Skip for now. You should see a complete learning card without signing in.
2. Read the explanation and its source. Longer cards scroll within the card. Use Next/Previous or swipe between pages. Saving must not rearrange the card you are reading.
3. Save one idea to Pocket. Mark one learned deliberately. Swiping alone does not mark it learned.
4. Open Read story to explore connected cards from a book or article, starting at the card you tapped. Check the author and source link. Read two cards, then open Pocket and resume it from Stories you're reading. A saved position records your place, not completion.
5. Try Listen in the feed and story reader. Moving cards or leaving the screen stops speech. It uses system/browser speech, can need a voice download or network service, and is foreground-only. On iPhone check silent mode and volume if it is quiet.
6. On the story's last card, try the optional practice. Explain before revealing. This is self-assessed practice and does not promote your spaced-review schedule.
7. Return to the feed and finish the short session. The app should show a real completion/exhaustion choice rather than pretending the library is infinite.
8. Open Your learning/settings to change interests, inspect seen history or undo dismissals. Seen history is not proof that you learned something.
9. Reopen the app to check the current card and saved story position. Export a backup before testing Replace or clearing storage. Preferences and positions travel with the backup.
10. Repeat discovery, source reading and saving offline after installing the web cache. External source pages and some voices still need connectivity.

In Explore, a card-text match opens that exact card inside its story; returning keeps your query. In Pocket, Search saved ideas searches only the selected collection, including source authors, story titles, topics and card text. Clear the search or switch collections to find something else. Book and article saves open inside their source story; original practical reads and private writing keep their full readers.

For a different reading voice or pace, open **Choose voice** below Listen. Pick **0.75×**, **1× (Normal)**, **1.25×** or **1.5×** speed. Search by voice name or language code and use **Preview voice** to hear a short public sample without changing your selected reader. **Use voice** selects it; close the picker and tap Listen to read the card. Searching, refreshing, changing speed, closing the picker, leaving the screen or backgrounding stops the sample.

Voice and speed follow you across cards and screens until the app reloads; neither is included in learning backups. **Use device default** resets the voice; **1×** resets speed. The picker lists only voices reported by the current device/browser, so it cannot promise access to every installed iPhone voice. If the list is empty, try **Refresh voices** or device default. Selecting a voice does not start the card automatically. Voice samples and card narration may use the device/browser's online speech service.

New learning is scheduled for recall after 24 elapsed hours. Existing schedules retain their stored dates. Editing an unreviewed personal idea keeps its first-review delay; editing a previously reviewed idea invalidates its old recall schedule while keeping its reflection.

## Useful feedback

Report the card/story title, action, expected result and what happened. The main question is whether this gives you an interesting next thing to learn in place of social scrolling. Also note unclear source context, repetitive recommendations, text you cannot reach, lost position or any false save confirmation. Keep private backup files and personal writing out of public bug reports.

## Preview limits

The catalog contains 66 editorial ideas and 12 stories, with 30 new book/article cards. It does not match Deepstash's catalog size or live publishing cadence. Full narration controls/downloads, hosted community, cross-device sync, large downloadable packs and signed native distribution remain outside this preview. Native exports check JavaScript; physical iPhone, VoiceOver and Safari installation still require device acceptance.
