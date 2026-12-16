# Songs

Every `.txt` file in this folder is a song. With `pnpm dev` running, new or edited files show up on the control screen straight away (a built copy needs a rebuild). Open `format-example.txt` for a ready-to-copy template.

```
*title*
Amazing Grace-John Newton      <- [title]-[artist]
*verse1-v*                     <- *[part name]-[shortcut key]*
Amazing grace! How sweet the sound
That saved a wretch like me!   <- every line is one slide
*verse2-V*                     <- capital letter = Shift + key
...
*chorus-c*
...
```

- **Title:** `*title*` on its own line, then `[title]-[artist]` on the next line, split at the first `-`. The title slide shows the title with the artist underneath. With no `*title*` block, the file name is used as the title.
- **Sections:** `*[part name]-[key]*`. The key is one letter or digit. A lowercase key is pressed on its own; uppercase means Shift + that key (`V` = Shift+V).
- **Lyrics:** every non-empty line under a header is one slide. Long lines wrap on screen automatically; blank lines are ignored.
- **Keys:** if a key is missing, invalid or already used in that song, the app picks one (the part's first letter, then its capital, then the next free key) and shows a warning above the song's lines.
- On the control screen, choosing a song goes straight to its title slide. Left/Right step line by line, and Ctrl+Left/Right switch songs.
