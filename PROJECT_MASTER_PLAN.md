# Harmony Haven EstateGuard — Project Master Plan

## Document control

| Field | Value |
|---|---|
| Project | Harmony Haven EstateGuard / Harmony Haven Estate |
| Document purpose | Single management, architecture, delivery, and maintenance reference |
| Status | Draft for estate-owner review and approval |
| Baseline inspected | `main` at commit `61a772d`; app version `4.0`, `versionCode` `23`, local data schema `15` |
| Initial scope | Harmony Haven Estate pilot on Android |
| Operating constraint | Use free tools and free service tiers; do not assume a paid billing account |
| Related documents | `README.md`, `PRODUCTION_PLAN.md`, `RELEASE_NOTES.md`, `DEPLOY.md`, `PRIVACY_POLICY.md`, `SECURITY.md` |

> This plan describes the repository as inspected. It does not certify that every demo feature is production-ready. Free-tier limits, provider terms, security rules, and device behaviour must be verified before a public pilot.

---

## 1. Executive project summary

EstateGuard is a mobile estate-security and community-coordination application branded for **Harmony Haven Estate** in Lekki, Lagos, Nigeria. The current Android app combines patrol checkpoint QR scanning, duty and patrol records, maps, incident reports, community groups and chat, safety check-ins, official notices, estate rules, SOS alarms, location sharing, user roles, and optional cloud synchronization.

The application is designed to give residents, guards, and estate administrators a shared operational view of security activity while retaining an offline-first experience. The current repository is a substantial demo and integration baseline, not a finished production security product.

The immediate management priority is to stabilize and secure the existing application before adding more features. The production priority is to make the core patrol, reporting, communication, and emergency workflows reliable across devices using a documented free-resource architecture.

### 1.1 Why the project is needed

Estate security operations commonly depend on paper logs, separate phone calls, informal messaging, and incomplete records. Those practices can make it difficult to answer questions such as:

- Was a patrol checkpoint actually visited?
- Which guard was on duty, and when?
- What incident was reported, where, and when?
- Has an SOS or missed safety check-in been acknowledged?
- Which notice or estate rule is currently active?
- What information is available when a phone has no network connection?

EstateGuard provides a common digital workflow for recording and sharing that information.

### 1.2 Problem statement

The project solves the problem of fragmented estate-security records and coordination by providing:

1. **Accountability:** timestamped, geotagged checkpoint scans and duty records.
2. **Faster coordination:** shared reports, notices, alarms, groups, and member communication.
3. **Continuity:** local data and queued/synchronized records when connectivity is intermittent.
4. **Control:** role-based experiences for residents, guards, coordinators, and administrators.
5. **Privacy controls:** explicit location sharing, expiring shares, data export, and account deletion flows.
6. **Maintainability:** a single repository containing the app, build scripts, rules, tests, and operational documentation.

### 1.3 Who the project is for

| Audience | Need | Primary value |
|---|---|---|
| Residents and households | Report incidents, receive notices, request safety check-ins, and choose location-sharing audiences | Better awareness and a direct communication channel |
| Estate security guards | Record duty, scan checkpoints, capture patrol evidence, and receive alarms | A repeatable patrol and escalation workflow |
| Security coordinators | Oversee guards, patrol activity, reports, and escalation | Operational oversight and follow-up |
| Estate administrators | Manage users, roles, checkpoints, rules, notices, and estate configuration | Central administration and auditability |
| Residents Association / estate owner | Own the pilot, approve scope, manage access, and approve releases | Accountable deployment and governance |
| Investors or demo reviewers | Evaluate the product experience | A demonstrable end-to-end estate-security workflow |

Visitors, contractors, and domestic staff may be affected by estate rules, but they are not assumed to be app users until an access model is approved.

### 1.4 Target devices and platforms

| Target | Current baseline | Planning guidance |
|---|---|---|
| Android phones | Android 7.0+ / API 24 minimum; target SDK 33 | Primary pilot platform; test low- and mid-range devices as well as current devices |
| Device hardware | Camera, GPS/location, microphone, vibration, and storage are used by features | Request permissions only when needed and provide usable fallbacks |
| Network | Mobile data or Wi-Fi; maps and cloud features need connectivity | Core records must remain usable offline |
| APK distribution | Sideloaded APK / GitHub release artifacts | Free distribution path; do not require a paid store account for the Android pilot |
| Tablets | Not a committed initial target | Consider responsive layouts after phone stability is established |
| iOS / web | Not part of the current free-only delivery scope | Revisit only after Android pilot acceptance; store distribution and native wrappers have separate costs |

The target device matrix should be recorded before pilot release, including Android version, screen size, camera/QR behaviour, location accuracy, battery restrictions, and network conditions.

---

## 2. Current codebase and architecture

### 2.1 Technical baseline

| Layer | Current implementation | Management implication |
|---|---|---|
| Android shell | `MainActivity.java` hosts a `WebView` and serves bundled assets | Native changes require Java/Android tooling; web changes are centralized in `assets/www` |
| Application UI | `index.html` plus `style.css`, `design.css`, and `material-you.css` | Large frontend with many role-specific screens and flows |
| Application logic | `app.js` contains state, rendering, authentication, patrol, maps, reports, chat, check-ins, and cloud sync | The main change surface; keep modules and tests explicit as it grows |
| Local persistence | `localStorage` for application state and IndexedDB for media blobs | Offline-first baseline; backup, migration, and conflict handling are critical |
| Maps and QR | Bundled Leaflet/jsQR/qrcode assets and map images | OpenStreetMap/Leaflet avoids a paid map API; attribution and tile usage rules still apply |
| Cloud integration | Firebase REST calls and `firebase-config.js`; Firestore/Storage rules are present | Optional integration must be tested with real rules and quotas |
| Backend functions | `functions/index.js` contains callable, trigger, and scheduled functions | The file itself notes that Functions deployment requires Blaze; this conflicts with a strict no-paid-account constraint |
| Build and CI | `build.sh`, GitHub Actions, Node smoke/migration harnesses | Free local/GitHub tooling can build and test the project |
| Distribution | Tracked demo APKs and release notes | GitHub Releases is a better long-term distribution and rollback mechanism |

### 2.2 Runtime architecture

```text
Android device (API 24+)
└── MainActivity / WebView
    ├── Bundled application
    │   ├── index.html
    │   ├── app.js
    │   ├── CSS themes and design system
    │   ├── maps, fonts, icons, Leaflet, jsQR, qrcode
    │   └── camera, microphone, geolocation, vibration APIs
    ├── Local data
    │   ├── localStorage: application state and session data
    │   └── IndexedDB: photos, audio, video, and other media blobs
    └── Optional network services
        ├── Firebase Authentication / Firestore / Storage REST
        ├── OpenStreetMap tiles through Leaflet
        └── Optional backend functions (requires a separate deployment decision)

Repository and delivery
├── Source, rules, documentation, and tests
├── GitHub Actions: syntax, smoke, migration, and APK build checks
├── build.sh: APK compilation, alignment, signing, and verification
└── APK distribution / GitHub Releases
```

### 2.3 Data and synchronization flow

```text
User action on device
        │
        ├── Save local state / media immediately
        ├── Update the visible UI without waiting for the network
        └── Record a sync candidate or deletion tombstone where supported
                          │
                          ▼
                 Optional cloud sync
                          │
              Firebase Auth + Firestore / Storage
                          │
              Other authorized devices pull and merge
```

The synchronization design must define identity, timestamps, deletion behavior, conflict resolution, retry behavior, and privacy rules. A successful local save must not be represented as a successful cloud save until the sync result is known.

### 2.4 Project tree view

```text
estate-guard/
├── AndroidManifest.xml                 Android package, permissions, SDK and version metadata
├── build.sh                            APK build and signing pipeline
├── assets/
│   └── www/
│       ├── index.html                  Application screens and navigation shell
│       ├── app.js                      State, features, migrations, and cloud sync
│       ├── style.css                   Base application styles
│       ├── design.css                  Current visual design
│       ├── material-you.css            Material You design layer
│       ├── firebase-config.js          Firebase web configuration placeholder/integration
│       ├── images/                     Estate map and image assets
│       ├── fonts/                      Bundled open-license fonts and licenses
│       └── vendor/                     Leaflet, QR, map marker assets
├── java/com/estateguard/patrol/
│   └── MainActivity.java               Android WebView wrapper and permission bridge
├── res/mipmap-*/                       Android launcher icons
├── functions/
│   ├── index.js                        Optional Firebase callable/trigger/scheduled code
│   └── package.json                    Node 20 backend dependencies
├── tools/
│   ├── smoke.js                        Frontend boot/state smoke harness
│   ├── migtest.js                      Local schema migration harness
│   └── seed-estate.js                  Owner-run Firebase bootstrap script
├── design/mockups.html                 Design reference/mockup material
├── docs/debug/                         Debug evidence and reproduction notes
├── .github/workflows/ci.yml            Free GitHub Actions checks and APK build
├── firebase.json                       Firebase rules/functions configuration
├── firestore.rules                     Firestore access rules
├── storage.rules                       Media storage access rules
├── .firebaserc                         Firebase project alias/configuration
├── MIN_VERSION.json                    Minimum supported app version metadata
├── README.md                           Install, feature, build, and version overview
├── PRODUCTION_PLAN.md                  Earlier production roadmap and free-stack proposal
├── RELEASE_NOTES.md                    Release history and known limitations
├── DEPLOY.md                           Backend deployment instructions
├── PRIVACY_POLICY.md                   Data collection, use, and user-rights summary
├── SECURITY.md                         Vulnerability reporting and security trust model
├── PROJECT_MASTER_PLAN.md              This management and architecture plan
├── *.apk                               Demo/release build artifacts
└── *.keystore                          Signing artifacts requiring security remediation
```

### 2.5 Module ownership

| Module | Owner role | Change rule |
|---|---|---|
| Android wrapper and manifest | Technical maintainer | Review permissions, WebView settings, SDK versions, and signing together |
| Frontend screens and features | Product maintainer + technical maintainer | Preserve role behavior and test offline/device flows |
| Local state and migrations | Technical maintainer | Never destructively migrate user data; retain backup behavior |
| Cloud sync and backend rules | Backend maintainer | Test authentication, authorization, pagination, retries, and deletion propagation |
| Patrol, SOS, and check-in safety flows | Security coordinator + technical maintainer | Treat as high-priority safety workflows with explicit failure handling |
| Privacy, consent, export, and deletion | Estate owner / privacy contact | Review before collecting new data or changing retention |
| Documentation and release management | Project maintainer | Keep README, release notes, and this plan current |

---

## 3. Users, roles, and access model

The application currently exposes a role ladder: resident, guard, security coordinator, admin, and root admin. Member tags such as estate chairman or treasurer are separate from the technical role.

| Role | Typical responsibilities | Data/actions that should be allowed | Restrictions to verify |
|---|---|---|---|
| Resident | Reports, notices, groups, check-ins, optional location sharing, profile/data controls | Read estate-shared information; create own reports/messages/check-ins | No administration; no access to other users' private contacts or records |
| Guard | Duty status, checkpoint scans, patrol history, reports, alarm acknowledgement | Create own scans/duty/alarm records within policy | Cannot alter another guard's records or estate configuration |
| Security coordinator | Guard oversight, patrol/report review, escalation coordination | Operational read/access appropriate to coordination duties | Administrative powers must be explicitly granted, not inferred from UI visibility |
| Admin | User/role management, checkpoints, rules, notices, group management | Manage estate configuration and operational records | Changes must be audited and protected by server-side rules |
| Root admin | Full estate administration and trust-anchor management | Manage root administrators and highest-risk configuration | Must use a privately held identity and recoverable administrative process |

Server-side authorization must remain authoritative. Hiding a button in the app is only a user-experience control, not a security boundary.

---

## 4. Functional scope and readiness

### 4.1 Core workflows

| Workflow | Current baseline | Production acceptance criterion |
|---|---|---|
| Authentication and profiles | Demo/local authentication with optional Firebase account flows | Verified account, recoverable sign-in, role assignment, and tested session expiry |
| Patrol checkpoint scanning | Camera/simulated scan, geotag, timestamp, photo capture | Real scan succeeds on supported devices; invalid/spoofed scans are handled; records sync or queue safely |
| Duty and patrol history | Local duty status, scan history, maps | Guard and administrator can reconcile records across devices |
| SOS and alarms | Local alarm/siren and optional alarm fan-out | Alarm creation, acknowledgement, offline behavior, and escalation are tested and honestly documented |
| Incident reports | Report creation, evidence, votes, filters, details | Report ownership, moderation, evidence storage, and status workflow are reliable |
| Groups and chat | Circles, committees, estate groups, text/media messages | Membership authorization, media upload/playback, and deletion behavior work across devices |
| Safety check-ins | Schedules, watchers, grace periods, local escalation | Missed-check-in behavior works when the app is open and is clearly limited when it is closed |
| Notices and rules | Admin-authored notices and estate rules | Current versions are visible to the correct audience and changes are audited |
| Live location | Audience selection, durations, simulated/demo radar behavior | Real location sharing is consented, expiring, revocable, and protected by authorization rules |
| Cloud sync | Firebase REST integration and local schema migrations | Two-device sync, offline retry, conflict handling, deletion, and quota behavior are verified |
| Data rights | Export and account-deletion flows | Export is complete and deletion is verified across local and cloud copies |

### 4.2 Scope priorities

**Must have before a production pilot**

- Security and credential remediation.
- Stable Android installation, permissions, maps, QR scanning, and offline data.
- Reliable role enforcement in deployed backend rules.
- Core patrol, report, notice, and alarm workflows.
- Tested backup/export and account deletion processes.
- Clear support, incident-response, and release procedures.

**Should have after core stabilization**

- Real cloud synchronization for all priority collections.
- Media compression and storage controls.
- Reliable notifications where the free architecture supports them.
- Device compatibility and accessibility improvements.

**Later / optional**

- Multi-estate onboarding and tenant isolation.
- Tablet-specific layouts.
- Advanced analytics, safety-index enhancements, and gamification.
- iOS distribution or other platforms with separate cost and tooling requirements.

---

## 5. Delivery roadmap

Estimates below are planning ranges, not commitments. The estate owner should approve scope and resources before each phase starts.

| Phase | Indicative timing | Main deliverables | Exit criteria |
|---|---|---|---|
| 0. Baseline and safety audit | Week 1 | Inventory code/data flows; review rules; identify committed credentials; decide disposition of paid Functions; assign owners | Owner approves scope and free stack; critical security findings have owners and deadlines |
| 1. Stabilize current Android app | Weeks 1–2 | Fix high-impact defects; verify permissions, maps, QR, local persistence, migrations, and CI | Syntax, smoke, migration, APK build, and device test matrix pass |
| 2. Free backend foundation | Weeks 2–4 | Configure an approved free backend; deploy/test rules; establish account and sync test accounts; define quotas | Two test devices can authenticate and synchronize without exceeding approved limits |
| 3. Core safety and pilot preparation | Weeks 4–6 | Validate patrol/report/SOS/check-in flows; prepare support and privacy runbooks; train pilot users | Representative pilot scenarios pass on the target device matrix |
| 4. Controlled pilot and hardening | Weeks 6–10 | Run a limited estate pilot; collect feedback and error evidence; tune sync/media; plan releases | Pilot acceptance criteria are met or a documented remediation plan is approved |
| 5. Ongoing development and maintenance | Continuous | Prioritized backlog, dependency updates, security reviews, documentation, and releases | Regular release and maintenance cadence is operating |

### 5.1 Phase 0 immediate actions

1. Name the product owner, technical maintainer, backend maintainer, security coordinator, and privacy contact. One person may hold multiple roles during the pilot.
2. Decide whether the current app remains a demo, enters a controlled pilot, or is held until backend work is complete.
3. Remove signing credentials and other secrets from source control; rotate any credential that may have been exposed. Production signing keys must be held privately.
4. Review `functions/index.js` and `DEPLOY.md`. Do not deploy Cloud Functions under a strict free-only constraint unless a genuinely free deployment path is confirmed.
5. Review `firestore.rules` and `storage.rules` with test accounts before relying on them. Do not place personal administrative identifiers in public documentation.
6. Establish a device test matrix and a baseline for sync failures, crashes, patrol completion, and alarm acknowledgement.

---

## 6. Free-resource architecture and guardrails

The goal is a **$0 operating design**, not a guarantee that every provider will remain free under all usage. Provider quotas and terms can change. The owner must verify current limits, region availability, billing requirements, and data-residency requirements before production use.

| Need | Free option | Constraints and required controls |
|---|---|---|
| Source control and CI | GitHub repository and GitHub Actions | Stay within Actions minutes/storage limits; keep secrets in GitHub Actions secrets, never in source |
| Android build tools | JDK, Android SDK command-line tools, existing `build.sh` | Free locally or through hosted CI; signing credentials remain private |
| App runtime | Android WebView and bundled web assets | No runtime license fee; keep WebView security settings under review |
| Offline state and media | Browser `localStorage` and IndexedDB | Device storage can be cleared; provide export/backup and do not treat it as the only copy |
| Authentication and database | Firebase Spark free services, if approved and available | Verify current free quotas; avoid assuming Functions are free |
| Media storage | Firebase Storage free tier or an approved free alternative | Compress media, set size/duration limits, monitor usage, and define deletion cleanup |
| Push notifications | Evaluate Firebase Cloud Messaging with a native implementation | Do not promise closed-app SOS delivery until receipt, permissions, and background behavior are tested |
| Maps | Leaflet with OpenStreetMap tiles | Follow OSM attribution and usage policy; avoid paid Google Maps dependencies |
| Fonts and icons | Bundled open-license fonts and local SVG assets | Retain license notices and record asset sources |
| Documentation | Markdown in GitHub; optional GitHub Pages | Keep the master plan and runbooks versioned with the code |
| Distribution | GitHub Releases / direct APK distribution | Avoid paid store accounts for the initial Android pilot; retain a rollback APK |
| Monitoring | GitHub Actions, local error evidence, and optional free monitoring tier | Do not collect personal content in crash reports; review retention |
| Scheduling | Device-local checks first; optional free external scheduler only if needed | A free scheduler is a fallback, not a substitute for reliable on-device behavior |

### 6.1 Explicitly excluded from the initial free-only plan

- Paid Firebase Cloud Functions deployment or a billing account required by Functions.
- Paid SMS OTP delivery; use an approved email-based flow instead.
- Paid map APIs such as Google Maps.
- Paid app-store distribution for the initial Android pilot.
- Paid monitoring, server hosting, or custom infrastructure unless separately approved.
- iOS distribution, which has separate Apple developer requirements and cost.

### 6.2 Quota management

- Record the selected provider, region, project owner, and current limits in the backend runbook.
- Check usage monthly and before each pilot release.
- Paginate cloud reads and avoid unnecessary full-state pushes.
- Cache unchanged data and reduce redundant writes.
- Compress and limit voice/video/photo uploads.
- Set an owner alert for approaching limits where the provider offers a free alert mechanism.
- Maintain an export/exit path so a provider change does not require a rewrite.

---

## 7. Data architecture and information management

### 7.1 Logical data groups

| Data group | Examples | Management concern |
|---|---|---|
| Identity and access | Users, session, roles, tags, root admins, guard/group codes | Authentication, authorization, revocation, and administrative audit |
| Patrol operations | Checkpoints, scans, duty status/log, photos | Accuracy, ownership, retention, and proof of patrol activity |
| Safety events | Alarms, SOS, live shares, area alerts | Consent, expiry, acknowledgement, and escalation |
| Community | Groups, members, messages, media | Membership authorization and media lifecycle |
| Reports and information | Reports, votes, map news, notices, rules | Moderation, current-version visibility, and audit history |
| Personal safety | Check-ins, watchers, SOS contacts, blocked contacts | High sensitivity; strict access and deletion controls |
| Operations and support | Audit log, errors, tombstones, sync metadata | Append-only behavior where required and minimal personal data in telemetry |

### 7.2 Required data-management rules

1. Every record needs a stable ID, owner/estate scope, timestamp, and deletion state where applicable.
2. Location data is collected only for a documented purpose and shared only with the approved audience.
3. Live shares have an expiry and can be stopped by the user.
4. Administrative actions are audited; audit records are not silently editable.
5. Exports and deletion requests are tested as real user workflows.
6. Cloud rules, storage rules, and client-side role checks are reviewed together.
7. Secrets, service-account keys, and production signing material never enter Git or documentation.
8. Retention and deletion rules are approved by the estate owner and reflected in `PRIVACY_POLICY.md`.

---

## 8. Project management and governance

### 8.1 Roles and decision rights

| Role | Accountable for | Approves |
|---|---|---|
| Estate owner / product owner | Vision, scope, pilot approval, free-resource constraint, release acceptance | Scope changes, pilot launch, production release |
| Technical maintainer | Code quality, Android/web implementation, CI, releases | Technical approach and merge readiness |
| Backend maintainer | Cloud configuration, rules, sync, quotas, backups | Backend deployment and quota changes |
| Security coordinator | Patrol/SOS/check-in requirements and operational acceptance | Safety workflow sign-off |
| Privacy contact | Consent, data rights, retention, policy accuracy | Privacy policy and data-flow changes |
| Pilot users | Device testing, feedback, operational validation | Pilot feedback and issue reproduction |

### 8.2 Backlog and change control

- Maintain a prioritized backlog with one line per request: problem, user, acceptance criterion, priority, effort, and dependencies.
- Label requests as **Must**, **Should**, **Could**, or **Later** using the scope rules above.
- A new feature does not displace a critical security or reliability fix without owner approval.
- Each change requires a branch, a focused pull request, tests, and documentation updates where relevant.
- Record important technical and scope decisions in a decision log.
- Do not commit directly to `main`; use reviewed pull requests and keep release branches stable.

### 8.3 Definition of done

A change is done when:

- The intended behavior and acceptance criterion are met.
- `node --check assets/www/app.js`, `node tools/smoke.js`, and `node tools/migtest.js` pass where applicable.
- The APK build and CI checks pass for Android-affecting changes.
- Offline, permission, role, and migration impacts have been considered.
- Release notes and relevant documentation are updated.
- No secrets, generated build output, or unrelated files are included.
- A rollback or upgrade path is identified for user-facing releases.

### 8.4 Status reporting

A short weekly status report during active delivery should contain:

- Completed milestones and accepted deliverables.
- Current risks, blockers, and decisions needed.
- Test/build status and open high-severity defects.
- Free-service quota or billing concerns.
- Next week's top three priorities and named owners.

---

## 9. Testing, release, and rollback plan

### 9.1 Test layers

| Layer | Coverage |
|---|---|
| Automated frontend checks | JavaScript syntax, boot/state smoke tests, schema migrations |
| Automated backend checks | Rules tests with resident/guard/admin/test accounts; authorization and denial cases |
| Device tests | Install/upgrade, permissions, camera/QR, GPS, microphone, storage, offline/online transitions |
| Workflow tests | Patrol, report, notice, group/chat, check-in, SOS, export/delete, and sync recovery |
| Release tests | APK signature/alignment, minimum version, upgrade from previous APK, rollback artifact |

### 9.2 Release checklist

1. Confirm scope, version number, `versionCode`, and schema version.
2. Run the automated checks and the relevant device test matrix.
3. Build with a privately controlled signing key; verify the APK.
4. Test installation over the previous signed build where supported.
5. Publish release notes with known limitations and migration instructions.
6. Distribute through the approved free channel and retain the previous working APK.
7. Monitor errors, sync failures, and user reports after release.
8. Roll back or issue a corrective release if a critical regression is found.

---

## 10. Maintenance and ongoing development

### 10.1 Maintenance cadence

| Cadence | Activities |
|---|---|
| During each pilot day | Review critical alarms/errors, sync failures, and user-reported problems; confirm support coverage |
| Weekly | Run tests, triage backlog, review new dependencies/assets, check free-service usage, and update status report |
| Monthly | Review security rules, permissions, backups/exports, privacy flows, release health, and documentation |
| Quarterly | Reassess architecture, provider terms, device matrix, disaster recovery, roles, and roadmap priorities |

### 10.2 Routine development work

- Fix defects in priority order: security/safety, data loss, core workflow failure, then usability.
- Update dependencies and vendored libraries deliberately; record versions and licenses.
- Preserve schema migrations and test upgrades from supported older states.
- Keep the app usable offline and make network failure states visible to users.
- Review new location, media, and telemetry collection before implementation.
- Keep `README.md`, `RELEASE_NOTES.md`, `DEPLOY.md`, and this plan aligned with the code.

### 10.3 Backup and recovery

- Provide an owner-controlled offline copy of exported estate data.
- Test JSON export and restoration procedures regularly.
- Define who can restore access, rotate administrative credentials, and recover a lost device.
- Do not assume a free provider includes automated backups; document the actual recovery procedure.
- Practice recovery from a failed sync, corrupted local state, and a compromised administrator account.

### 10.4 Support and incident response

| Severity | Example | Initial response expectation |
|---|---|---|
| Critical | SOS failure, exposed credentials, unauthorized data access, widespread data loss | Immediate escalation to owner/security/technical leads; suspend affected release or access where necessary |
| High | Core patrol/report/sync failure affecting multiple users | Triage promptly, reproduce, mitigate, and communicate status |
| Medium | Single-feature or single-device failure with workaround | Schedule fix and verify workaround |
| Low | Documentation, cosmetic, or minor usability issue | Include in normal backlog |

Incident records should include impact, affected versions/users, evidence, containment, root cause, corrective action, and prevention. Personal or security-sensitive evidence must be shared only through an approved private channel.

---

## 11. Risk register

| Risk | Impact | Mitigation | Owner |
|---|---|---|---|
| Signing keys or service credentials remain in source control | Account takeover, unsafe upgrades, data exposure | Remove from Git, rotate exposed credentials, use private key storage and CI secrets | Estate owner + technical maintainer |
| Cloud Functions conflict with free-only constraint | Unexpected billing or deployment blocker | Disable/replace paid deployment path; document the approved free alternative | Backend maintainer |
| Free-tier quota exhaustion | Sync, media, or notification outage | Monitor quotas, paginate, cache, compress media, and maintain an exit/export path | Backend maintainer |
| Offline/cloud conflict or lost updates | Incomplete or inconsistent estate records | Stable IDs, timestamps, tombstones, conflict policy, retry tests, and user-visible sync status | Technical + backend maintainers |
| SOS or missed check-in does not reach a closed device | Safety-critical failure | Test background behavior, provide honest limitations, and maintain fallback contact/escalation procedure | Security coordinator |
| Location privacy breach | Harm to residents and legal/privacy exposure | Consent, audience restriction, expiry, revocation, minimization, and deletion testing | Privacy contact |
| WebView or frontend vulnerability | Data or device compromise | CSP, least-privilege permissions, escaping, dependency review, and security testing | Technical maintainer |
| QR/GPS spoofing or inaccurate location | False patrol evidence | Anti-spoofing/accuracy checks, admin review, and clear evidence limitations | Security coordinator |
| Single-estate data model blocks expansion | Costly later redesign | Add estate scoping before multi-estate requirements are accepted | Technical maintainer |
| Third-party outage or policy change | Loss of cloud features | Offline mode, exportable data, documented alternative provider, and usage review | Estate owner + backend maintainer |
| Tracked APK/signing artifacts bloat or leak history | Repository and distribution risk | Use release artifacts, clean history where appropriate, and rotate credentials | Technical maintainer |

---

## 12. Success measures and pilot acceptance

The owner should establish actual baselines during Phase 0. Suggested pilot measures are targets to agree, not claims about current performance.

| Measure | What to track | Pilot acceptance idea |
|---|---|---|
| Patrol record completeness | Required checkpoints scanned and synchronized per shift | Agreed checkpoint completion and sync rate |
| Sync reliability | Successful syncs, retries, conflicts, and data-loss incidents | No unresolved data-loss incidents; failure rate within agreed limit |
| Alarm workflow | SOS/check-in creation, acknowledgement, and escalation tests | All representative test scenarios pass or have an approved safety workaround |
| Report workflow | Report submission, visibility, moderation, and resolution | Residents and administrators can complete the agreed workflow |
| Device reliability | Crashes, permission failures, camera/QR and GPS failures | No open critical device blocker on the pilot matrix |
| Privacy controls | Consent, sharing expiry, export, and deletion tests | All required privacy scenarios pass |
| Free-operation health | Usage against approved free limits and unexpected billing | No unexpected charges; quota headroom reviewed monthly |
| User adoption | Active guards/residents and completed core workflows | Agreed minimum pilot participation and feedback threshold |

---

## 13. Open decisions for the estate owner

1. Is the immediate goal an investor demo, a controlled estate pilot, or a production release?
2. Who owns the Firebase/backend account and who can approve changes to it?
3. Which free backend will be used, and which current functions will be removed or replaced?
4. What is the pilot size and which devices/Android versions must be supported?
5. Which email verification provider and administrative contact process will be used?
6. What data region, retention period, and deletion procedure are required?
7. Who responds to safety incidents and privacy/security reports outside working hours?
8. Which features are deferred until the core workflows pass pilot acceptance?

---

## 14. Source map for future maintainers

| Information | Primary source |
|---|---|
| Install, features, build, versions | `README.md` |
| Current release changes and known limitations | `RELEASE_NOTES.md` |
| Earlier production proposal | `PRODUCTION_PLAN.md` |
| Android package, permissions, SDK | `AndroidManifest.xml` |
| WebView behavior | `java/com/estateguard/patrol/MainActivity.java` |
| Frontend features and data schema | `assets/www/app.js` |
| Cloud integration | `assets/www/app.js`, `assets/www/firebase-config.js` |
| Backend authorization | `firestore.rules`, `storage.rules` |
| Optional backend code | `functions/index.js` |
| Automated checks | `tools/smoke.js`, `tools/migtest.js`, `.github/workflows/ci.yml` |
| Privacy and security | `PRIVACY_POLICY.md`, `SECURITY.md` |

---

## 15. Maintenance commitment

The project is manageable when one person can answer five questions without searching through code:

1. What is the current approved scope and release?
2. Which users and devices are supported?
3. What data is collected, where is it stored, and who can see it?
4. What is the next prioritized change and who owns it?
5. How do we build, test, release, back up, and recover the application using the approved free resources?

This master plan is the starting point for those answers. It should be updated at every major release, architecture decision, security review, and pilot milestone.
