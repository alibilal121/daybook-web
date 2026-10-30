# Source synchronization — 2026-10-30

This change captures the current server-maintained source in its matching repository. Local environment files, credentials, user uploads, private library files, dependency folders, generated builds, logs, Python caches, and timestamped backup copies are excluded. Database content and production files are not replaced by this synchronization.

The cleanup branch starts from GitHub main and retains repository-only documentation, migrations, tests, and source files unless explicitly obsolete. Git history and existing branches are preserved.

The deploy script copies new build output without deleting older hashed assets that may still be used by open browser sessions.
