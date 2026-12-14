# Sol Conflict: website and releases

This repository serves [solconflict.com](https://solconflict.com) from GitHub Pages
(the files at the root of `main`) and holds the Windows builds as GitHub Releases.

The page reads the latest release from the GitHub API. Its Download button points at the
first `.zip` asset with "win" in its name, so a new release shows up on the site without
any change here.

## Publishing a build

From the game repository, after `tools\export.ps1`:

```powershell
powershell -File tools\release.ps1 -Notes "What changed"
```

That zips the Desktop export folder as `SolConflict-<version>-windows.zip` and creates
the release `v<version>` here.
