---
name: Clinical Decision Support Prototype
description: A restrained clinical workspace for case submission and structured review
colors:
  ink: "#1d2024"
  secondary: "#50565d"
  primary: "#1f4196"
  primary-hover: "#16306f"
  ground: "#ffffff"
  folder: "#e9c97f"
  folder-inside: "#f0dba6"
  folder-ink: "#4d3f1f"
  player: "#22262b"
  line: "#d6d2c9"
  verification: "#276044"
  red-flag: "#b3261e"
  missing: "#ffe08a"
  immediate: "#8f1812"
  emergent: "#c22f27"
  urgent: "#f5a742"
  semi-urgent: "#ffd666"
  non-urgent: "#bfe0c9"
typography:
  display:
    fontFamily: "Source Sans 3, system-ui, sans-serif"
    fontSize: "42px"
    fontWeight: 600
    lineHeight: 1.12
  heading:
    fontSize: "20px"
    fontWeight: 600
  body:
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
  secondary:
    fontSize: "14px"
  code:
    fontFamily: "Source Code Pro, monospace"
rounded:
  control: "5px"
  tab: "10px"
  dialog: "12px"
spacing:
  small: "8px"
  medium: "16px"
  gutter: "24px"
---

# Design System: Clinical Decision Support Prototype

## Overview

The user approved a conventional clinical workspace after reviewing rendered code prototypes. Precision, visible reasoning and clear task states guide the design. Recruiters can explore substantial example cases and a short optional demonstration; clinicians can scan urgency, differential reasoning and missing information.

## Colors

The interface is a patient's folder: an open manila folder with white papers lying in it. Manila is the only decorative color. Every other color carries meaning: blue is something to click, red is danger, amber is missing or uncertain, green is verified or complete. The urgency scale uses its own conventional run from dark red to green. Likelihood uses neutral bars, so it is not mistaken for urgency.

## Typography

Source Sans 3 serves headings and body with deliberate size and weight hierarchy. Source Code Pro is reserved for ICD-10 codes and identifiers. Short clinical reasoning remains visible. Body text uses a bounded reading measure around 65–75 characters.

## Layout

The page is at most 1280px wide. The entry page opens with what the product does beside the walkthrough, then the folder. Examples lie on the folder as sheets of paper; the form is a page below them. Results put the report beside one sheet of review priorities. On narrow screens, red flags precede the report in both semantic and visual order.

## Elevation & Depth

Only loose things cast a shadow: the walkthrough player and the example sheets. Everything else lies flat.

## Shapes

Paper has square corners. Folder tabs have 10px corners and always carry a label: the page title, or a way of entering the case. Controls have 5px corners. Icons are sparse, consistently stroked SVGs for warnings, verification, external links, upload and progress.

## Components

**Watch the walkthrough** is the main invitation. On the entry page it is a large player showing the film itself: the documents are read and sorted once in silence, then rest, and move again on hover or focus. Its play button keeps pulsing until the visitor starts filling in the form. Other pages, including the wait for a result, keep a smaller button in the header with the same pulse. Reduced motion shows a still picture.

An incomplete case never shows a low urgency level; it says there is too little information to judge. The urgency scale shows all five standard levels in order and enlarges the one that applies, so its place is clear without explanation. "What these levels mean" gives the waiting times and their source.

A verified code is a link that looks like one: a green check with "Verified", then underlined "Read on MedlinePlus" with a box-and-arrow icon that moves on hover. An unverified code is plain text.

Primary actions use filled blue buttons; secondary actions use outlined buttons. Progress uses submitted, queued, analyzing and ready stages without invented percentages. The clock and gear turn inside the current stage.

The walkthrough is a 47-second film for someone who has never heard of the product and will watch once. A family doctor's records, a visit note, blood test results and a medicine list, are sent online from the office computer to the hospital's computer. The app reads them as one PDF, sorts the key details, and shows a finished review. The patient is stable and needs hospital tests; the film and the examples avoid emergencies, because an emergency would not wait for a document review. The film names its audience, hospital clinicians, through places and words rather than an illustrated character.

Text and motion take turns. There is no caption bar. Each sentence is short, large and inside the picture, in open space, and everything else holds still or steps back until it has been read. The review builds one part at a time with a pause after each. The documents use realistic sections, but only the details that matter are written out in full; the rest trails off into an ellipsis and faint lines, so they read as real documents without asking to be read.

The film uses everyday colours (dark monitors, white paper, brick and grey buildings, amber for semi-urgent and missing) and a neutral dark player. It does not follow the application's palette. The player offers play/pause, seek, replay and enlarge, not steps. Narrow screens use their own composition. With reduced motion, objects cut to their new place instead of travelling. The film ends with Load this example and Use my own case.

The entry page shows every example at once as a sheet with its real text. A case with missing details has highlighted gaps; the one-word case is a nearly empty page. Visitors can see that poor input was planned for before they click. An incomplete case carries a notice above its result.

## Do's and Don'ts

- Do distinguish urgency, likelihood and terminology verification.
- Do label synthetic examples outside the clinical narrative.
- Do preserve focus, keyboard controls, readable errors and draft recovery.
- Don't add decorative colored side stripes, eyebrow labels, excessive icons, nested cards or tinted boxes around ordinary text.
- Don't join facts with middle dots, repeat the disclaimer, or put status in badges.
- Don't leave a folder tab empty.
- Don't hide short reasoning behind unnecessary disclosures.
- Don't imply that an HTTP health response proves Celery or Groq readiness.
