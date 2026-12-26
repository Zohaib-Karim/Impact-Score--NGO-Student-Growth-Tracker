# Publishing changes to GitHub

The project remote is already configured:

```text
https://github.com/Zohaib-Karim/Impact-Score--NGO-Student-Growth-Tracker.git
```

To publish local changes on `main`:

```bash
git status
git add -A
git commit -m "Describe your change"
git push
```

Git ignores `.env` and `.env.local`. Keep real API keys and secrets in those local files, and commit only safe example values in `.env.example`.

If Git asks you to authenticate, use Git Credential Manager or GitHub CLI (`gh auth login`). Never paste a personal access token into a source file or commit it to the repository.
