---
name: Prompt Field Skill Workbench
description: A task-first AI skill directory for finding, reading, and copying original SKILL.md files.
colors:
  ink: "#192826"
  paper: "#f5f7f6"
  surface: "#ffffff"
  surface-muted: "#edf2f0"
  line: "#d4dfdb"
  line-strong: "#7a8d86"
  primary: "#14665d"
  primary-dark: "#0d4c45"
  primary-soft: "#e0f1eb"
  signal: "#ad5236"
  error: "#8d302c"
  error-soft: "#fbeae7"
  warning: "#754711"
  warning-soft: "#fff1d9"
  control-border: "#6e827b"
  on-dark: "#ffffff"
  search-surface: "#203a36"
  search-muted: "#c6d9d3"
typography:
  display:
    fontFamily: "Segoe UI, PingFang SC, Microsoft YaHei, sans-serif"
    fontSize: "2.75rem"
    fontWeight: 650
    lineHeight: 1.15
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Segoe UI, PingFang SC, Microsoft YaHei, sans-serif"
    fontSize: "2rem"
    fontWeight: 650
    lineHeight: 1.15
    letterSpacing: "-0.03em"
  body:
    fontFamily: "Segoe UI, PingFang SC, Microsoft YaHei, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.65
  code:
    fontFamily: "SFMono-Regular, Consolas, Liberation Mono, monospace"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.7
rounded:
  sm: "5px"
  md: "14px"
spacing:
  xs: "8px"
  sm: "16px"
  md: "24px"
  lg: "40px"
  xl: "64px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-dark}"
    rounded: "{rounded.sm}"
    padding: "8px 12px"
    height: "44px"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "8px 12px"
    height: "44px"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "20px"
  search-field:
    backgroundColor: "{colors.search-surface}"
    textColor: "{colors.on-dark}"
    rounded: "{rounded.sm}"
    height: "52px"
---

# Design System: Prompt Field Skill Workbench

## Overview

Prompt Field is a workbench for finding an AI skill, checking its inputs, and copying the original `SKILL.md`. The optimizer is the first workspace on the homepage. The catalog follows it, with search, categories, count, and results kept together. Skills with example images appear before skills without images.

Use paper, ink, and teal to keep the interface familiar. Teal marks the primary action, selection, and focus. Terracotta is reserved for the brand mark, not small link text. Let headings, proximity, and spacing do the work of labels. Keep text that changes what someone does next: input requirements, exact source links, privacy notices, and recovery instructions.

## Color roles

- Use paper for the canvas, surface for panels and editors, and surface-muted for secondary surfaces and hover. Give all skill image wrappers the same neutral backdrop.
- Use ink and muted for text. Use primary and primary-dark for controls, links, selection, and focus. Keep the result header on the same surface as the input header and apply the accent to its live state.
- Use line for decorative separators and control-border for control outlines. Use explicit muted foregrounds for disabled controls to keep labels readable.
- Use teal for active and complete states, amber for partial results, and red for errors and destructive actions. Keep the existing state labels and icons alongside color.

## Layout

- Keep the catalog title and search close to the filter row and results. Use one result count for visible feedback and polite announcements.
- Use a 1440px maximum canvas, with three columns at 1100px and up, two on intermediate widths, and one at 640px and below. The navigation wraps rather than hiding destinations, and the optimizer stacks input before output on mobile.
- Lead skill cards with the title, one-sentence purpose, and input requirements. Show a contained image only when a real example exists. Keep the same information and action order for engineering and image-generation skills.
- Keep card surfaces flat and use a clear outline for focus. Use one prominent action (`复制 SKILL.md`) and one secondary action (`查看原文`). Move source and ID to detail.

## States

- Filters expose selection with `aria-pressed`. Controls such as search clear and dialog close use at least 44px targets.
- The native skill dialog starts with the title, requirements, file link, and copy controls. Status messages sit outside the selectable original. An optional disclosure loads the full example when opened. Restore focus on close, and distinguish a failed source read from clipboard denial.
- Group optimizer mode and template in one toolbar; show template guidance in the menu. Keep provider settings behind the title-row control. Use one divided surface for input and output, with input before output on mobile. Put live state, cancel, copy, and jump-to-latest controls next to the result. Keep output as selectable plain text, follow new text only at the bottom, and leave the scroll position alone when the reader moves up. Announce state changes rather than every fragment. Keep partial text after interruption and allow returning to the previous complete result. Requests do not save credentials; explicit saving and provider disclosure stay next to the relevant controls.
- Use short, actionable copy, not animated placeholders or labels that repeat headings. Keep visible focus, flexible text layout, and predictable keyboard order.
