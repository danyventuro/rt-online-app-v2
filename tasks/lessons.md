# Lessons

- Saat user menetapkan nama fallback dan code space untuk perbaikan review, gunakan nilai tersebut secara persis pada implementasi dan pelacakan pekerjaan; jangan mempertahankan nama demo atau kode issue lama.
- For shared identity or branding fixes, verify every pre-data state—especially auth gates and route fallbacks—and centralize the fallback so those screens cannot drift from loaded views.
- When the user explicitly says to implement directly, treat that as approval to proceed and do not add another design-review checkpoint.
- When a user gives a specific, low-risk visual adjustment with clear constraints, implement it directly and verify the result instead of delaying with redundant clarification.
- For share-report footer gap adjustments, change the reserved mobile bottom padding in both the shell and its skeleton by the requested delta so their layouts remain synchronized.
- Never stop a dev server merely by killing every listener on its port. Record the exact spawned process tree, verify ownership, and terminate only those PIDs so an existing user-run server is preserved.
- For this project, when the user requests a code change, edit only the relevant code by default. Do not start or stop dev servers, run browser automation, create commits, or add supporting documentation unless the user explicitly requests it.
- When the user asks to hide a financial account "from the dropdown and its value," treat that as hiding the complete detail row (label and amount) in every requested balance disclosure, then explicitly confirm whether aggregate totals must also exclude that account because this changes the accounting result.
- Before publishing a fix, confirm the requested work code and product fallback name, then keep the branch, commit, and PR title aligned with that identity.
- When replacing a PR, verify its current GitHub state before acting; if the user already closed it, leave it untouched and publish only the requested replacement.
- Do not create sibling worktrees, repository copies, or new project folders unless the user explicitly requests them; keep work in the current repository and preserve existing local changes when synchronizing branches.
