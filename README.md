# Shashwath Gowda: portfolio

A plain HTML site with no build step. `index.html` is the text, `styles.css` the look, `script.js` the movement.

## Common changes
- **Calendly link:** paste it into `BOOKING_URL` at the top of `script.js`. A "Book a call" button then appears in the contact section.
- **Add a missing video:** in `index.html`, find the comment that starts with `MISSING` and follow it. You only need the YouTube ID, the part after `v=`.
- **Your photo:** save it as `images/shashwath.jpg` and follow the note in the About section.
- **Text and numbers:** edit them in `index.html`. The 7K and 59K dots are set by `START` and `ALL` in `script.js` (one dot is 100 people).
- **Colours:** change them at the top of `styles.css`.

## Good to know
If a visitor's device has animations turned off, they see a still version with a "Turn on" button. Adding `?motion` to the address also turns them on.

## Before publishing
Search `index.html` for `MISSING` and `CONFIRM` and deal with each one. Get client permission for the clips in `media/`.
