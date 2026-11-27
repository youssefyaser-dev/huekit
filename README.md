# Huekit

A small colour toolkit for interface work. Pick a colour and see it in RGB, HSL and OKLCH, build a ramp and harmonies from it, and check text contrast against WCAG.

![Huekit](docs/screenshots/kit.png)

## What is inside
- `src/color.js` has the conversions (hex, HSL, OKLab and OKLCH), WCAG relative luminance and contrast ratio, harmonies, ramps, a black or white text picker, and `fixContrast`, which nudges lightness until a pair reaches the target ratio.
- Ramps step evenly in OKLCH lightness, so the steps look evenly spaced, unlike HSL.

## Tests
Contrast is checked against published numbers (black on white is 21, #767676 on white is 4.54, #777777 is 4.48). OKLCH of red is checked against the reference values. Round trips, harmonies, ramp ordering and the contrast fix are covered too.

## Run
```
npm test
npm start   # http://localhost:8807
```
