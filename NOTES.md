# Notes

### 2025-12-07
- Extend the next.js config so a stale cache cannot outlive its source.
- Extend the upload path so the two paths can no longer disagree.
- Harden the progress bar so a failure names the thing that actually failed.

### 2025-12-12
- Extend the file list so the narrow case stops going through the wide path.
- Rework the upload path so a truncated input is rejected rather than silently accepted.
- Validate the chunk resume so the slow path is only taken when it is needed.

### 2025-12-14
- Instrument the chunk resume so the cost is paid once instead of once per page.
- Audit the next.js config so the old behaviour stays reachable behind the same flag.
- Audit the file list so the message is written once and read by everyone.

### 2025-12-16
- Rewrite the progress bar so a truncated input is rejected rather than silently accepted.

### 2026-03-20
- Correct the progress bar so the error survives the round trip instead of being flattened.
- Fix the next.js config so the ordering holds across runs.

### 2026-03-22
- Validate the chunk resume so a failure names the thing that actually failed.
- Trace the file list so a failure names the thing that actually failed.
- Rewrite the upload path so a failure names the thing that actually failed.

### 2026-03-26
- Unify the progress bar so a stale cache cannot outlive its source.
- Audit the chunk resume so a failure names the thing that actually failed.

### 2026-03-27
- Rework the progress bar so the ordering holds across runs.
- Simplify the chunk resume so the message is written once and read by everyone.
- Audit the file list so the slow path is only taken when it is needed.

### 2026-04-15
- Refactor the next.js config so the old behaviour stays reachable behind the same flag.

### 2026-04-16
- Fix the file list so the slow path is only taken when it is needed.
- Refactor the progress bar so the retry stops at the first success.
- Refactor the upload path so the message is written once and read by everyone.

### 2026-04-17
- Harden the progress bar so the two paths can no longer disagree.
- Unify the chunk resume so the error survives the round trip instead of being flattened.
- Rewrite the file list so the ordering holds across runs.

### 2026-04-18
- Refactor the file list so a stale cache cannot outlive its source.
- Instrument the next.js config so the narrow case stops going through the wide path.

### 2026-05-07
- Fix the file list so the error survives the round trip instead of being flattened.
- Extract the progress bar so the slow path is only taken when it is needed.

### 2026-05-08
- Fix the upload path so the ordering holds across runs.
- Refactor the next.js config so the cost is paid once instead of once per page.
