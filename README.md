# 🧮 Khatiyan Calculator

A React & Next.js web application to calculate **land ownership shares** from Bangladeshi **Khatiyan (খতিয়ান)** records.  
It converts **Ana, Gonda, Kora, Kranti, and Til (আনা–গন্ডা–কড়া–ক্রান্তি–তিল)** into **decimal (শতক)** and distributes shares across multiple owners, heirs, and plots (**দাগ**).

---

## 🚀 Features

### ✅ Khatiyan & Plot (`দাগ`) Input

- 🏷️ Input Khatiyan number (optional)
- 📏 Input total land in **শতক (decimal)**
- 📚 Add single or multiple **plots (`দাগ`)** with individual or shared land amounts and live preview validation
- 🏷️ Optional dag-level multi-entry **`গং`** allocation to add separate owner groups and Ana–Gonda–Kora–Kranti–Til shares for a plot, allocating remaining entitlement from general/`এজমালী` land
- 🔤 RTL Bengali UI (`Noto Sans Bengali`) with Light and Dark theme support

### 👤 Owner & Heir Management

- 👤 Add single or multiple **owners** with shares in **Ana–Gonda–Kora–Kranti–Til**
- ⚡ **Quick Share (`দ্রুত অংশ`)** presets (`১/২`, `১/৩`, `১/৪`, `১/৮`), copy from above, and **remaining share (`বাকি অংশ দিন`)** helper for faster entry
- 🚫 **No Possession (`দখল নেই`)** support to keep share records accurate while zeroing out possessed land where applicable
- 👨‍👩‍👧‍👦 **Heir calculations**: support for deceased owners (`মৃত মালিক (ওয়ারিশ)`) and automatic heir distribution
- 👥 Owner groups (`সম্পত্তির মালিকানা দলের রূপরেখা`) & mutation (`নামজারি`) tracking

### 📐 Logic & Validation

- 🔁 Automatic conversion between fractional shares and decimal (`শতক`) / `গন্ডা-কড়া`
- 🧮 Precise land-share mathematics via `heirShare.ts` and family-tree rules
- ❌ Form-level validation (`validation.ts`) catching invalid dags, ratios, or heir chains before calculation
- ⚡ Lazy evaluation to avoid unnecessary full recalculations on single-field edits

### 📊 Result Views & Export

- 📈 **ResultCharts** — visual breakdown of shares per owner and per plot
- 📋 **ResultTable** — detailed and printable breakdown per owner and per plot
- 🗂️ Reusable share-rendering cells (`EffectiveAnaCell`, `GondaKoraCell`, `GondaKoraText`)
- 📄 Printable layout & PDF export (`pdfExport.ts`)
- 🖼️ PNG image export (`imageExportDom.ts`, `exportStyles.ts`)

### 💾 Persistence, Templates & Cloud Sync

- 💾 LocalStorage persistence (`storage.ts`) with manual and automatic saving, plus JSON backup/import
- 🗂️ Saved Khatiyan library (`khatiyanLibrary.ts`, `SavedKhatiyansModal`) and record list/row management (`EntryList`, `EntryRow`)
- 📋 Template system (`TemplateModal`, `ComplexTemplateModal`, `templates.ts`) for saving and reusing khatiyan and owner presets
- ↩️ **Undo / Redo** (`useWorkspaceHistory`) with up to 50 workspace steps (`Ctrl + Z` / `Ctrl + Y`)

### ⌨️ Productivity & UX

- 📱 Responsive layout designed for desktop, tablet, and mobile screens
- 🧭 Light and Dark mode support (`useTheme.ts`)
- 🎨 Warning/error modals (`ErrorModal`) and toast notifications (`toast.ts`)
- ⌨️ Keyboard shortcuts (`useKeyboardShortcuts*`, `ShortcutHints`)

---

## ⌨️ Keyboard Shortcuts

| Keys                    | Action                                               |
| ----------------------- | ---------------------------------------------------- |
| `Alt + N`               | নতুন মালিক যোগ করুন (New owner)                      |
| `Alt + Shift + N`       | নতুন খতিয়ান শুরু করুন (Snapshot current work first) |
| `Ctrl + S`              | সংরক্ষণ করুন (Manual save)                           |
| `Ctrl + O`              | লাইব্রেরি খুলুন (Saved khatiyans)                    |
| `Ctrl + Enter`          | ফলাফল হিসাব করুন (Calculate)                         |
| `Ctrl + Z` / `Ctrl + Y` | আগে / পরে (Undo / Redo, up to 50 steps)              |
| `Esc`                   | সব পপআপ/মোডাল বন্ধ করুন (Close modals/popups)        |

---

## 🧱 Tech Stack

- ⚛️ **Framework:** React / Next.js (TypeScript)
- 🎨 **Styling:** Tailwind CSS
- 🔤 **Typography:** Noto Sans Bengali (Google Fonts)
- 💾 **Local Persistence & State:** React Hooks, LocalStorage, JSON backup/import
- ☁️ **Cloud Sync (Optional):** Firebase Authentication & Cloud Firestore
- 📤 **Exports:** PDF & PNG (`pdfExport.ts`, `imageExportDom.ts`)

---

## 📁 Project Structure

````text
src/
  app/                  # Next.js pages, layout, and global styles
  components/
    khatian/
      forms/            # KhatiyanHeaderForm, OwnerForm, DagForm, presets
      modals/           # SavedKhatiyans, Template, EntryList/Row, PDFOptions, Bulk Add
      visualization/    # ResultCharts, ResultTable, shared share-rendering cells
    common/               # ErrorModal, ConfirmDialog, shared UI components
  hooks/                  # useTheme, useDragAndDrop, useWorkspaceHistory, keyboard shortcuts
  lib/
    constants/            # templates.ts and unit/option constants
    exports/              # pdfExport.ts, imageExportDom.ts, exportStyles.ts
    firebase/             # Firebase client init & Firestore sync helpers
    types/                # Shared TypeScript interfaces and types
    utils/                # heirShare.ts, validation.ts, khatiyanLibrary.ts, storage.ts, toast.ts

---

## 🚦 Getting Started

### Prerequisites
- Node.js 22+
- npm / yarn / pnpm

### Install
```bash
npm install
````

### Run dev server

```bash
npm run dev
```

### Build (production)

```bash
npm run build
```

### Lint

```bash
npm run lint
```

---

## 🔜 Roadmap Ideas

- ✉️ Email verification and account deletion workflows
- 📤 Export entire khatiyan library as JSON/CSV
- 🔍 Global search & filter for saved khatiyans
- 🎨 Theme toggle for dark/light mode
- 📊 More chart types (bar, pie, stacked) for owner vs. plot shares
- 📝 Rich Bengali inline help / tooltip documentation

---

## 🤝 Contributing

1. Fork the repo and create your feature branch (`git checkout -b feature/amazing-feature`)
2. Commit your changes (`git commit -m 'Add amazing feature'`)
3. Push to the branch (`git push origin feature/amazing-feature`)
4. Open a Pull Request

---

## 📜 License

Distributed under the MIT License. See `LICENSE` for more information.

## Cloud Sync Setup

Cloud backup is optional. LocalStorage and the existing JSON backup/import flows continue to work when signed out. Sign in with Google or an email/password account to sync saved khatiyans, owner presets, and heir presets across browsers. Email/password accounts support sign-up, sign-in, password reset, and sign-out.

Create a Firebase project, enable Google and Email/Password in Firebase Authentication, create a Cloud Firestore database, and configure the Firebase web app values in `.env.local` using the variables listed in `.env.example`. The client SDK uses the signed-in Firebase session directly; no database URL or server service-account credential is needed.

Data is stored at `users/{uid}/{savedKhatiyans|ownerPresets|warishPresets}/{recordId}`. Each record is merged by ID and `updatedAt`; deletions are represented by tombstones. Local account caches stay separate when switching accounts in one browser. The app only syncs while authenticated and online; local persistence and JSON backup/import continue to work without signing in.

Deploy the included Firestore rules with the Firebase CLI (`firebase deploy --only firestore:rules --project your-project-id`). The rules allow authenticated users to read and write only the three sync subcollections under their own UID; physical deletes are denied because the app syncs deletions as tombstone records. Firestore encrypts stored data at rest, but the app does not provide end-to-end encryption. Data from a previous cloud storage backend is not automatically migrated; use a JSON backup/import to transfer local records.
