# 💬 Daybook Chat — Documentation

**Last updated:** 2026-09-11
**Status:** Backend 39/39 tests passing · Frontend redesign

---

## Files

| File | Purpose |
|---|---|
| `src/contexts/ChatContext.jsx` | Socket + state |
| `src/pages/chat/ChatList.jsx` | Conversation list |
| `src/pages/chat/ChatThread.jsx` | Message view |
| `src/pages/chat/NewChat.jsx` | Start DM |
| `src/pages/chat/GroupCreate.jsx` | Create group |
| `src/components/chat/ChatAvatar.jsx` | Avatar (shared) |
| `src/components/chat/MessageBubble.jsx` | Message bubble (shared) |
| `api/routes/chatRoutes.js` | REST endpoints |
| `api/services/chatService.js` | Business logic |
| `api/sockets/chatSocket.js` | Socket.IO handlers |
| `api/scripts/test-chat.js` | Test suite |

## Design Tokens

| Token | Class |
|---|---|
| Background | bg-paper |
| Card | bg-white rounded-2xl border border-line |
| Primary text | text-ink |
| Secondary text | text-slate |
| Border | border-line |
| Primary action | bg-emerald-600 |
| Danger | bg-rose-500 |

## API Endpoints (`/api/chat/*`)

- GET    /conversations — list mine
- POST   /conversations — create DM or group
- GET    /conversations/:id — details
- GET    /conversations/:id/messages — paginated
- POST   /conversations/:id/messages — send
- POST   /conversations/:id/read — mark read
- POST   /conversations/:id/leave — leave group
- POST   /conversations/:id/add — add participant
- DELETE /conversations/:id/participants/:userId — remove
- DELETE /messages/:id — soft delete own
- GET    /unread-count — total unread

## Socket Events

Client to Server: chat:join, chat:message, chat:typing, chat:read, chat:leave
Server to Client: chat:message, chat:notification, chat:typing, chat:read, chat:presence

## Features

| Feature | Backend | Frontend |
|---|---|---|
| Direct messages | yes | yes |
| Group chats | yes | yes |
| Real-time delivery | yes | yes |
| Read receipts | yes | yes |
| Online presence | yes | yes |
| Last seen | yes | yes |
| Typing indicator | yes | yes |
| Push for offline | yes | n/a |
| Reply threading | yes | pending |
| Soft delete | yes | yes |
| Unread badge | yes | yes |
| Attachments | yes | pending |
| Emoji reactions | no | no |

## Testing

Run the test suite:

    cd /path/to/local/workspace/realtime.erydu.com/api
    node scripts/test-chat.js

Expected: 39 passed · 0 failed

Credentials:
- Use a synthetic local test account with a newly generated password.
- Use a synthetic local test account with a newly generated password.

## Changelog

2026-09-11 — Session 1
- Added read receipts (readByUserIds)
- Added online presence + last seen
- Added push for offline users
- Added users.last_seen column
- Fixed message length cap to 2000 chars
- 39/39 tests passing

2026-09-11 — Redesign
- Extracted ChatAvatar + MessageBubble shared components
- Redesigned all 4 screens with app design tokens
- Removed all .bak files

## Roadmap

Session 2: Image + voice messages
Session 3: Reply UI + reactions
Session 4: Search + mute + archive

## Troubleshooting

"Cannot access variable before initialization" — TDZ bug. Move computed values ABOVE usage in JSX.

"Messages don't appear" — F12 Network → WS filter → is socket connected?

"Socket failed" — Apache needs mod_proxy_wstunnel enabled.

---

## 🎯 Session 3 — Reactions (single per user)

**Model:** One reaction per user per message (Slack-style).

| Action | Result |
|---|---|
| React ❤️ | shows ❤️ count 1 |
| Same user reacts 👍 | ❤️ replaced by 👍 |
| Same user taps active reaction again | removed (toggle) |
| A ❤️, B ❤️ | ❤️ count 2 |
| A ❤️, B 👍 | ❤️ 1 · 👍 1 |
| B taps 👍 again | 👍 gone, ❤️ stays |

**API:** POST /api/chat/messages/:id/reactions — body { emoji } → { added: true } or { removed: true }

**Socket:** chat:reaction broadcast to conv:N room on every change

**DB:** message_reactions table with (message_id, user_id, emoji) unique key

**Service logic (chatService.addReaction):**
1. If (message_id, user_id, emoji) exists → DELETE that row (toggle off)
2. Else → DELETE all of user's reactions on that message → INSERT new emoji


---

## Session 4 - Group Chat (create + manage)

### Roles

| Role | Can do |
|---|---|
| **owner** | Everything: rename, change avatar, add/remove admins, delete group |
| **admin** | Add/remove members, rename, pin messages |
| **member** | Send messages, leave group |

The creator becomes owner. Only owners can change roles or delete the group.

### Limits

| Rule | Value |
|---|---|
| Max group size | 256 members |
| Group title max length | 80 chars |
| Min members to create | 2 (creator + 1 other) |
| Add permissions | owner / admin only |
| Delete permissions | owner only |
| Delete type | soft delete (deleted_at column) |
| Membership | open - anyone can be added (no friendship check) |

### API endpoints

| Method | Path | Body | Who |
|---|---|---|---|
| POST | /chat/conversations | { type: 'group', title, participantIds[] } | Any user |
| GET | /chat/conversations/:id | - | Participant |
| PUT | /chat/conversations/:id | { title?, avatar? } | owner / admin |
| POST | /chat/conversations/:id/add | { userIds[] } or { userId } | owner / admin |
| DELETE | /chat/conversations/:id/participants/:userId | - | owner / admin (self = leave) |
| PUT | /chat/conversations/:id/participants/:userId/role | { role: 'admin' or 'member' } | owner only |
| POST | /chat/conversations/:id/leave | - | self |
| DELETE | /chat/conversations/:id | - | owner only (soft delete) |

### Socket events

| Event | Direction | Payload | Meaning |
|---|---|---|---|
| chat:conversation-added | server -> user room | { conversationId } | You were added, call chat:join |
| chat:conversation-updated | server -> conv room | { conversationId, title?, avatar?, added?, userId?, role? } | Group changed |
| chat:conversation-deleted | server -> conv room | { conversationId } | Group soft-deleted |
| chat:join | client -> server | { conversationId } | Join a group's room |

### React admin UI

Location: /path/to/local/workspace/daybook-admin/src/pages/chat/ChatConversations.jsx

Components:

- src/components/chat/CreateGroupModal.jsx - create group with title + participant picker
- src/components/chat/ManageMembersDrawer.jsx - add/remove members, promote/demote, list
- src/components/chat/RenameGroupModal.jsx - rename a group
- src/components/chat/UserPicker.jsx - searchable multi-select (client-side filter of /admin/users)

Row actions (menu on group rows):

- Manage members
- Rename
- Delete group (soft)

Flow:

1. Click + New group then CreateGroupModal
2. Enter title + pick members then POST /chat/conversations
3. Row menu then Manage members then ManageMembersDrawer
4. Add: POST /chat/conversations/:id/add with userIds[]
5. Remove: DELETE /chat/conversations/:id/participants/:userId
6. Promote: PUT /chat/conversations/:id/participants/:userId/role
7. Rename: PUT /chat/conversations/:id
8. Delete: DELETE /chat/conversations/:id (owner only)

### DB schema additions

    ALTER TABLE conversations ADD COLUMN deleted_at TIMESTAMP NULL DEFAULT NULL;
    ALTER TABLE conversations ADD INDEX idx_deleted_at (deleted_at);

All list queries must filter WHERE deleted_at IS NULL.

### Client flow when added to a group

1. Server emits chat:conversation-added to user:<id> room
2. Client listens, calls socket.emit('chat:join', { conversationId })
3. Server verifies participant via ChatService.isParticipant
4. Server joins socket to conv:<id> room
5. Client now receives messages live

---

## Session 5 - Chat Feature Expansion

Extended the chat system with search, pin, star, mute, emoji picker,
live notifications, group editing, avatar uploads, result sharing,
push notifications, and scoped delete.

### Message Search

**Endpoint:** `GET /api/chat/search?q=<query>&limit=50`

Searches message bodies across all conversations the user is a participant of.
Case-insensitive, minimum 2 chars, capped at 100 results.

Access rules:
- Only messages in conversations the user is an active participant of
- Excludes soft-deleted messages and conversations
- Returns: id, conversationId, conversationTitle, senderUsername, body, attachmentType, createdAt

**Frontend:** `src/pages/chat/ChatSearch.jsx`
- Debounced input (350ms)
- Matching text highlighted with amber mark
- Click result -> /chat/<id>?messageId=<id> -> auto-scroll + amber ring

### Pin / Unpin Messages

**DB:** `messages.pinned_at TIMESTAMP NULL`

Endpoints:
- `POST /api/chat/messages/:id/pin` - body { pinned: true, conversationId }
- `GET /api/chat/conversations/:id/pinned` - pinned list

**Socket:** `chat:pin` broadcast to conv:<id> room

**UI:** Collapsible amber strip under the header. Click item to scroll.
Unpin via PinOff icon on each row.

### Star / Unstar Messages (personal bookmark)

**DB:** `messages.starred_at TIMESTAMP NULL`

Endpoints:
- `POST /api/chat/messages/:id/star` - body { starred: true }
- `GET /api/chat/starred` - all starred messages for the user

**UI:** `src/pages/chat/StarredMessages.jsx` at /chat/starred.
Accessible via the star icon in the ChatList header.

### Mute / Unmute Conversations

**DB:** `conversation_participants.muted` (pre-existing)

**Endpoint:** `POST /api/chat/conversations/:id/mute` - body { muted: true }

Behavior:
- Muted conversations still receive messages but skip push notifications
- ChatRow renders a BellOff icon next to the name
- Unread badge renders grey instead of emerald

### Full Emoji Picker

**File:** `src/components/chat/EmojiPicker.jsx`

6 categories (Smileys, Gestures, Hearts, Objects, Food, Activities).
Search filters across all. Accessible via the SmilePlus icon in the
message hover menu.

### Delete Chat / Leave Group (scoped)

**Endpoint:** `DELETE /api/chat/conversations/:id`

Behavior depends on conversation type:

| Type | Actor | Result |
|---|---|---|
| direct | either user | soft-delete for that user only |
| group | owner | soft-delete for everyone |
| group | non-owner | blocked (use /leave) |

**Response:** { success: true, scope: 'user' | 'group' }

Socket emit:
- user:<id> for direct chat hides
- conv:<id> for group deletes

### Group Edit + Avatar Upload

**Modal:** `src/components/chat/EditGroupModal.jsx`

Owner/admin only (via conversation.myRole).
- Title input (max 80 chars)
- Round dashed avatar picker -> opens device gallery
- Image upload via POST /api/media/upload (5 MB limit)
- Save -> PUT /api/chat/conversations/:id

### User Profile Avatar Upload

**Component:** `src/components/profile/AvatarUploader.jsx`

**Endpoint:** `PUT /api/users/me` - body { avatar, username? }

Flow: pick image -> upload to /api/media/upload -> save URL via PUT.
Updates AuthContext.updateUser so the new avatar propagates across
the app (chat, header, profile, message bubbles).

### Result Sharing to Chat

Message shape:

    {
      "attachmentType": "result",
      "metadata": {
        "kind": "quiz or lesson or achievement or streak",
        "title": "Chinese Basics Quiz",
        "score": 85,
        "total": 100,
        "lessonId": "lesson-1-1",
        "url": "/app/results/quiz/42",
        "icon": "trophy"
      }
    }

**DB:** messages.metadata JSON, attachment_type enum includes 'result'

Components:
- ResultCard.jsx - renders share card with icon, title, score, progress bar
- ShareResultButton.jsx - drop onto any result screen
- ChatPickerSheet.jsx - pick a conversation to send the result to

### Push Notifications on Chat Message

Fire-and-forget push after sendMessage, handled in
ChatService._pushToRecipients(convId, senderId, msg):

1. Load participants of the conversation
2. Filter out the sender
3. Filter out participants with muted = 1
4. For each remaining recipient call notificationService.notify with:
   - override.title = sender username
   - override.body = message preview
   - override.action_url = /app/chat/<convId>?messageId=<msgId>
   - data = { conversationId, messageId, type: 'chat' }

**Service worker:** public/firebase-messaging-sw.js
- notificationclick handler navigates an existing tab or opens a new one
- resolveUrl() builds an absolute URL from clickUrl | action_url | conversationId
- Falls back to /app/ when no URL is provided

### Live Notification Bell

**Socket event:** notifications:new emitted to user:<id> room

Wiring:
- notificationService.setIo(io) called from server.js after app.set('io', io)
- useNotifications subscribes to notifications:new and notifications:changed
- Badge bumps in real time when a notification arrives
- 30s safety-net poll, paused while tab is hidden

### Notification Drawer

**File:** src/components/notifications/NotificationDrawer.jsx

Admin-style design:
- Category-colored icons (emerald chat, blue learning, purple social, amber achievements)
- Unread indicator dot + emerald-tinted row background
- Hover reveals a trash icon
- Mark-all-read button (top right)
- Skeleton loading, empty state
- Click row -> marks read + navigates via action_url

### Hearts Refill UX

Behavior change: instant refill disabled when hearts_refill_cost_xp = 0.

**Before:** POST /progress/hearts/refill returned 400 when cost = 0
(console error on every lesson with empty hearts).

After:
- Returns 200 with { disabled: true, reason: 'timer_only', message }
- Frontend detects the disabled flag and shows a countdown instead
- Countdown card: "Next heart in 24:12" and "+1 heart every 30 min"
- Paid refill button only shows when hearts_refill_cost_xp > 0

### Files added / modified

Backend (server):
- services/chatService.js - search, pin, star, mute, scoped delete, push
- services/notificationService.js - socket bridge via setIo, clickUrl
- services/heartsService.js - refill UX returns 200
- routes/chatRoutes.js - 10+ new routes
- routes/userRoutes.js - PUT /me for avatar + username
- routes/learningRoutes.js - refill always 200
- server.js - wire setIo after app.set('io', io)

Web app:
- src/pages/chat/ChatSearch.jsx (NEW)
- src/pages/chat/StarredMessages.jsx (NEW)
- src/pages/chat/ChatList.jsx (redesigned)
- src/pages/chat/ChatThread.jsx (redesigned + pinned strip + mute + star)
- src/components/chat/EmojiPicker.jsx (NEW)
- src/components/chat/ResultCard.jsx (NEW)
- src/components/chat/ShareResultButton.jsx (NEW)
- src/components/chat/ChatPickerSheet.jsx (NEW)
- src/components/chat/EditGroupModal.jsx (NEW)
- src/components/chat/MessageBubble.jsx (pin/star/emoji actions)
- src/components/profile/AvatarUploader.jsx (NEW)
- src/components/notifications/NotificationDrawer.jsx (redesigned)
- src/hooks/useNotifications.js (live socket + visibility-aware poll)
- src/contexts/ChatContext.jsx (metadata passthrough)
- src/pages/learning/Lesson.jsx (share button + refill UX)
- src/pages/learning/Achievements.jsx (share button)
- src/pages/profile/Profile.jsx (avatar upload)
- public/firebase-messaging-sw.js (notificationclick handler)

DB migrations applied:

    ALTER TABLE messages ADD COLUMN metadata JSON NULL;
    ALTER TABLE messages ADD COLUMN pinned_at TIMESTAMP NULL DEFAULT NULL;
    ALTER TABLE messages ADD COLUMN starred_at TIMESTAMP NULL DEFAULT NULL;
    ALTER TABLE messages MODIFY COLUMN attachment_type
      ENUM('image','file','audio','video','result') NULL;
    ALTER TABLE conversation_participants
      ADD COLUMN deleted_at TIMESTAMP NULL DEFAULT NULL;
    ALTER TABLE conversations ADD COLUMN deleted_at TIMESTAMP NULL DEFAULT NULL;
    ALTER TABLE users ADD COLUMN avatar VARCHAR(500) NULL;

### Testing checklist

| Feature | How |
|---|---|
| Search | /chat/search -> type "quiz" -> click result |
| Pin | hover message -> Pin icon -> amber strip appears |
| Star | hover message -> Star icon -> /chat/starred |
| Mute | ChatThread menu -> Mute -> row shows BellOff |
| Emoji | hover message -> SmilePlus -> full picker |
| Delete chat | ChatThread menu -> Delete chat (own view only) |
| Delete group | ChatThread menu -> Delete group (owner only) |
| Leave group | ChatThread menu -> Leave group (non-owner) |
| Edit group | ChatThread menu -> Edit group -> title + avatar |
| Profile avatar | Profile -> click circle -> gallery -> upload |
| Share result | Complete lesson -> Share button -> pick conversation |
| Push | Close tab, send message, tap notification -> opens chat |
| Bell | Live badge bump on new notification |
| Hearts | Run out -> timer card, no refill button when cost = 0 |
