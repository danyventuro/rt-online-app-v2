# Lessons

- When a user gives a specific, low-risk visual adjustment with clear constraints, implement it directly and verify the result instead of delaying with redundant clarification.
- Never stop a dev server merely by killing every listener on its port. Record the exact spawned process tree, verify ownership, and terminate only those PIDs so an existing user-run server is preserved.
- For this project, when the user requests a code change, edit only the relevant code by default. Do not start or stop dev servers, run browser automation, create commits, or add supporting documentation unless the user explicitly requests it.
- When the user asks to hide a financial account "from the dropdown and its value," treat that as hiding the complete detail row (label and amount) in every requested balance disclosure, then explicitly confirm whether aggregate totals must also exclude that account because this changes the accounting result.
