# Patches for code that is not on this branch yet

`today-calm-books.patch` fixes the books shelf on the calm Today page (branch `feat/today-calm-desktop-20261005`, not merged into `main` yet):
the page asked `/marketplace/purchases` (no such route; the real one is `/marketplace/my-purchases`), read `item.title` (the API sends `title_en` / `title_ar`),
and linked to `/marketplace/book/:id`. It also adds the "Continue reading" card (`src/components/dashboard/ContinueReading.jsx`) under the lesson cards.

Apply on that branch: `git apply docs/patches/today-calm-books.patch` (the two new files and `src/lib/shelfBooks.js` are on this branch already).
