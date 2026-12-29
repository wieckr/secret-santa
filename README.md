# Grandkids' Secret Santa

A little web page for the grandkids' Christmas gift exchange. No server and no build step: it is plain HTML, CSS and JavaScript served by GitHub Pages.

## The two modes

**🎁 My Pick** — each kid taps their own name, taps the present three times, and sees who they are buying for.

**🎄 Exchange Day** — for the day presents are swapped. A wheel picks who opens first. That person gets a silly challenge, guesses who their Secret Santa was, and the answer is revealed. Their Santa goes next, and so on round the whole group. It ends with the full list and "Super Sleuth" awards for correct guesses. Progress is remembered on the device, so a refresh does not lose your place.

## How the picks work

- Nobody picks themselves or a sibling.
- Nobody gets the same person two years running.
- The picks are worked out from the year, so every phone shows the same answer all year, and a new set appears on January 1.
- To look at a different Christmas, use the arrows at the bottom of the page or add `?year=2027` to the address.

The picks are not stored anywhere secret: anyone who taps another name can see that pick. It runs on the honor system.

## Changing the names

Edit `FAMILIES` and `KIDS` at the top of [santa.js](santa.js). Each inner list in `FAMILIES` is one set of siblings. Changing the names reshuffles the picks for every year, so do it before anyone has looked. New names also need a color in `COLORS` at the top of [app.js](app.js).

## Checking the rules

```bash
node tests/draw.test.js
```
