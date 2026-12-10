# TalentEdge: High-Level Features and Use Cases

**Reviewed against the current source:** 4 December 2026

**Product:** College-first placement-readiness and training operations platform.

TalentEdge gives colleges a workspace to run a structured placement-preparation program. Students follow the learning path and track their own results; trainers and college administrators manage their permitted cohorts; platform administrators manage shared content and platform operations.

## High-level feature list

### 1. College workspaces and role-based access

- Separate college workspaces keep members, students, batches, learning activity, assessments, interviews, and reports scoped to each institution.
- The college roles are student, trainer, interview panelist, and college administrator. Platform administrators use a separate platform console and account system.
- Workspace members can be invited, assigned a role and batch, activated or deactivated, and supported with password-reset and account-management flows.
- Protected APIs enforce role, workspace, and assignment permissions. Workspace and platform audit records provide an activity history.

### 2. Student placement-readiness program

- A student dashboard brings together curriculum progress, upcoming assessments, interview activity, feedback, and readiness details.
- The 40-day roadmap covers technical training, aptitude and reasoning, communication and HR, core CS revision, and placement simulations.
- Students can open text lessons, video links, and PDF materials, complete learning checks, and record supported day and material progress.
- Learning materials have concise cards and course viewers; progress is saved to the student account. Material review is self-reported.

### 3. Assessments and coding practice

- Students take assigned assessments and review results when released. Supported questions include multiple choice and coding questions.
- Trainers and college administrators can manage assessments within their assigned scope, review submissions, adjust scores, provide feedback, and release results.
- Assessments support versions, scheduling, due dates, attempt limits, late-submission settings, and result-release rules.
- Students can see attempt counts and their best result for an assessment.
- The coding sandbox and coding assessments send programs to a separately configured Judge0-compatible service. Test cases and execution limits are enforced server-side.

### 4. College cohort and curriculum administration

- College administrators manage batches, student records, workspace members, trainer assignments, and permitted settings. Trainers work with their assigned students and batches.
- Platform-shared materials are centrally authored and released by platform administrators. College administrators can hide or unhide shared items for their students.
- College-added materials remain disabled unless a platform administrator enables the setting. College administrators cannot edit centrally shared materials during the pilot.

### 5. Interview workflow

- College administrators maintain interview panelists and schedule, update, cancel, and follow up on technical and HR interviews.
- Panelists see their assigned interviews and submit rubric evaluations and remarks.
- Students can review their interview schedules, scores, feedback, and follow-up information.

### 6. Student and institution analytics

- Students see individual assessment trends, competency factors, topic performance, and a personal next-skill focus based on their lowest-scoring domain.
- College administrators see batch readiness distribution and workspace-level analytics. Trainers see analytics within their assigned scope.
- Readiness thresholds and skill indicators support training guidance; they are not validated hiring or placement predictions.

### 7. Reports and placement certificate

- Authorized staff can review activity, assessment, interview, and available placement-outcome reports, with supported CSV and PDF exports.
- Students can review their placement-readiness certificate. A score of 70% unlocks the clear certificate and PDF download; below that threshold, students see a masked certificate and draft preview.

### 8. Platform administration and shared content releases

- The separate platform console manages college workspaces, workspace lifecycle, administrator invitations, plans, subscriptions, platform accounts, and audit history.
- Platform administrators can author curriculum materials and assessment templates, organize them by roadmap day, preview and edit a draft in an overlay editor, publish versioned releases, apply a release to selected colleges, inspect rollout status, and roll back by applying a previous release.
- Shared-content rollout preserves college customizations and student progress according to the release workflow.
- Platform administrator sign-in currently uses email and password without an authenticator-code step.

### 9. Plans, usage, and billing

- Pilot, Campus, and Campus Plus plans define features and limits for students, staff, batches, and AI usage. The Pilot catalog is configured for 100 active students by default.
- College administrators can review plan status and usage. Where billing is configured, they can start Razorpay subscription checkout, cancel at period end, and review payment and invoice history.
- Server-side entitlement checks gate applicable plan features and limits.

### 10. AI guidance and account communications

- When configured and explicitly enabled, Gemini can generate personalized student recommendations and trainer summaries. Local rule-based guidance is available as a fallback.
- AI recommendations and readiness indicators are advisory and intended for training guidance.
- When Resend is configured, the app can deliver invitations and supported account lifecycle messages and record delivery attempts.

### 11. Operational support

- MySQL persistence and migrations support workspaces, accounts, curriculum progress, assessments, submissions, interviews, audit records, subscriptions, and related activity.
- Health and readiness endpoints, request IDs, database backup tooling, and demo data support deployment and operations.

## Top use cases

| Use case | Primary roles | Typical workflow | Outcome |
|---|---|---|---|
| **Guide a student through placement preparation** | Student, trainer | Follow the 40-day roadmap, review materials, complete learning checks and assessments, then review results and feedback. | Student progress, assessment history, and readiness factors are available in one place. |
| **Set up a college cohort** | College administrator, trainer | Create a batch, invite students, assign trainers, and manage scoped access. | The college can organize a cohort and give staff access to the records they need. |
| **Run and review assessments** | Student, trainer, college administrator | Publish an assessment, take attempts, review the best score and attempt history, and release trainer feedback. | Assessment activity and results are visible to the student and authorized staff. |
| **Coach from student performance** | Student, trainer | Review personal topic and skill performance, identify a next focus area, and direct practice toward that area. | Follow-up is based on the student’s recorded learning and assessment results. |
| **Conduct a mock interview cycle** | College administrator, panelist, student | Schedule an interview, complete a rubric evaluation, and let the student review scores and follow-up. | Interview schedules and evaluations are linked across authorized roles. |
| **Award a readiness certificate** | Student | Reach the 70% readiness threshold and download the unlocked certificate PDF. | Students can view and download the certificate after qualification. |
| **Manage and distribute shared learning content** | Platform administrator, college administrator | Author and publish a content release, apply it to selected colleges, and manage visibility for students. | Colleges receive centrally maintained materials while retaining student progress. |
| **Monitor a college cohort** | College administrator, trainer | Review batch readiness, student progress, assessment activity, and interview reports; export supported reports. | Staff can plan training follow-up using workspace-scoped information. |
| **Operate the platform across colleges** | Platform administrator | Provision workspaces, invite administrators, manage plans and subscriptions, publish shared content, and review audit history. | Platform operations remain separate from college-level student record access. |

## External services and availability notes

| Service | Purpose | Deployment requirement or boundary |
|---|---|---|
| **Judge0-compatible service** | Coding assessment and sandbox execution | Must be hosted separately and configured with a server-side URL and any required authentication. Public endpoints may not provide guaranteed capacity or uptime. |
| **Google Gemini** | Optional AI recommendations and summaries | Requires a Gemini key and explicit external-processing enablement. Student data is sent to the provider when this feature is enabled. |
| **Resend** | Invitation and account emails | Requires an API key, verified sender, and public application URL. Provider acceptance does not confirm inbox delivery. |
| **Razorpay** | Subscription checkout and payment records | Requires an active merchant account, configured prices, server credentials, and verified webhooks. |

## Product boundaries

- Readiness and AI guidance are for training support, not admissions, hiring, placement decisions, or guarantees.
- ATS, recruiter, college SIS, and other roster integrations are not implemented.
- Email, AI, billing, and coding depend on their provider configuration; code being present does not mean those services are ready in every deployment.
- The Pilot plan currently defaults to 100 active students; confirm the deployed plan and capacity before inviting a cohort.

## Related project documentation

- [Feature guide](FEATURE_GUIDE.md)
- [API authorization map](API_AUTHORIZATION.md)
- [AI governance](AI_GOVERNANCE.md)
- [Pilot deployment checklist](V1_PILOT_DEPLOYMENT_CHECKLIST.md)
- [Operations runbook](OPERATIONS_RUNBOOK.md)
