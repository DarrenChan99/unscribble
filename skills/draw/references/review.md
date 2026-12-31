# Review

Whoever drew it is the worst judge of it. Do all four.

**1. The checker.** Runs with every draw. It finds words that overflow, overlap, are too small or too pale, lines through words, loose or crossing arrows, parts too close together, and labels on hidden 3D parts. A pass means tidy, not good.

**2. Your own eyes.** Open the `.view.png`. Ask:
- Squint. Is the most important thing the first thing you see?
- Can you follow it in one pass, without jumping around?
- Is any area crowded while another is empty?
- Do lines land exactly on what they name?
- Could you delete something and lose nothing? Delete it.
- Does it look drawn by a person with a pen? If it looks like clip art, use fewer shapes, hatching and more white.
- Zoom in on busy parts: `--crop x,y,w,h` saves a close-up.

**3. Is it true?** Check each arrow's direction, sign, unit, contact point and order against the source or a calculation. Every number needs a source. Mark examples and "not to scale" on the drawing itself.

**4. A fresh reader.** Give a new agent only the PNG, never the message or the code. Ask: "What is this telling you? Then list anything unclear, wrong or ambiguous." If the answer isn't your message, redraw. Don't argue with the reader.

Redrawing from a photo or sketch: `--compare original.png` saves both side by side. Match the idea and the layout, not every detail.

Stop when a full pass changes nothing that a reader would notice.
