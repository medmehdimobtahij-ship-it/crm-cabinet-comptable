# CRM Cabinet

[![Tests](https://github.com/medmehdimobtahij-ship-it/crm-cabinet-comptable/actions/workflows/tests.yml/badge.svg)](https://github.com/medmehdimobtahij-ship-it/crm-cabinet-comptable/actions/workflows/tests.yml)

In a small accounting firm, getting a new client means juggling emails, follow-ups written down somewhere, an engagement letter copied from a Word template, folders created by hand in SharePoint, and client info split between Pennylane and SharePoint.
It's easy to forget a follow-up or send a letter with a blank left in it.

I built this CRM so the whole path, from first contact to signed engagement letter, lives in one place.

**What problem it solves:** no forgotten follow-up and no engagement letter sent with a blank, because prospects, letters, emails and client folders are tracked in one tool.

![Dashboard](docs/tableau-de-bord.png)

| Prospect pipeline | Client onboarding |
|---|---|
| ![Pipeline](docs/pipeline.png) | ![Onboarding](docs/onboarding.png) |

| Clients and SharePoint folders | Generated engagement letters |
|---|---|
| ![Clients](docs/clients.png) | ![Letters](docs/livrables.png) |

## What it does

- **Dashboard**, new prospects, signed fees and conversion rate over the period you pick, plus what to do next, with CSV export
- **Prospect pipeline**, drag and drop across four stages, with follow-up reminders and a warning when one is overdue
- **Engagement letters**, the Word file is filled from the client record. Anything still missing stays highlighted in yellow, so nothing goes out half-done
- **Signature tracking**, each letter shows whether it is waiting to be sent, out for signature or signed
- **Client onboarding**, a new client gets a private link to an online questionnaire and uploads their documents there. The link expires, is stored hashed, and only ever shows that client's own form
- **Outlook**, each user connects their own mailbox, sees the emails with a prospect and can reply from the CRM
- **Clients**, synced from Pennylane (read-only), with their SharePoint folders created for each year

I wrote it in plain PHP 8 and JavaScript, without a framework, so it runs on basic shared hosting.
I also spent time on security, since it handles client data: hashed passwords, lockout after too many attempts, encrypted tokens, Microsoft sign-in.

This repo is the public version. The firm's branding, settings and letter templates have been replaced with fictional ones.

## Tech stack

- PHP 8 and plain JavaScript, no framework (runs on basic shared hosting)
- JSON file storage
- Word templates filled from the client record
- Microsoft 365 (Outlook, SharePoint) and Pennylane API, both optional
- Python and pytest for the end-to-end tests, GitHub Actions

## How to run

You need PHP 8.2+ with the `dom`, `mbstring`, `openssl` and `zip` extensions. No account, no internet.

- Windows: `demo.bat`
- macOS / Linux: `./demo.sh`

Then open http://127.0.0.1:8080 (login `demo` / `demo`). The demo comes with fake clients, prospects, letters and onboarding files. Microsoft 365 and Pennylane are switched off.

Tests (Python): `pip install pytest requests python-docx cryptography tzdata` then `python -m pytest tests -q`.
They run the real PHP server against fake Microsoft and Pennylane servers.

## Limits

- Data is stored in JSON files. Fine for a few users, but a bigger firm would need a real database.
- Microsoft 365 and Pennylane are only tested against simulated servers in this repo.
- The letter templates are fake and have no legal value.
- A few features (opening a folder in Explorer, reading Outlook signatures) only work on Windows.

The interface is in French, since it was made for a French firm.

All data in this repository is synthetic. No client data is included.

MIT licence. Made by Mehdi Mobtahij.
