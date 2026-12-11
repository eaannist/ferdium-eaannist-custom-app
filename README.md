<p align="center">
  <img src="./branding/logo.png" alt="Ferdium" width="128"/>
</p>

# Ferdium - eaannist custom app

Personal fork of [Ferdium](https://github.com/ferdium/ferdium-app).

## Upstream

Thank you to the [Ferdium](https://github.com/ferdium/ferdium-app) contributors. Ferdium is a hard fork of [Franz](https://github.com/meetfranz/franz).

Documentation lives in the upstream project: [ferdium.org](https://ferdium.org) and [ferdium/ferdium-app](https://github.com/ferdium/ferdium-app).

This fork contains breaking changes. It is not intended as a contribution back to Ferdium.

The installed program is FerdiumECA (`ferdium-eaannist-custom-app`). On Windows its user data is `%APPDATA%\FerdiumECA`, separate from Ferdium.

## Installation

Install this fork from [Releases](https://github.com/eaannist/ferdium-eaannist-custom-app/releases). Each stable version is published there as an installer wizard and as a portable zip.

If Ferdium is already present, the wizard can copy that profile into the FerdiumECA folder and can uninstall Ferdium. Leaving Ferdium installed keeps both programs.

## Changes in this fork

- Custom application icon.
- Each service icon keeps the original recipe artwork and can be customized with hue, saturation, and tint.
- Idle services are unloaded (sleep mode). A service that is playing audio stays loaded. Sleep mode can be turned off for a single service, which then stays loaded.
- Notification checks are queued. A sleeping service asks for a check after a configurable interval. One service is read at a time, with a pause between checks.
- Workspaces are removed. Services can be placed in colored, collapsible groups in the sidebar.
- Service dark mode, Dark Reader, `user.css`, and recipe `darkmode.css` are removed.
- Todos and Sentry are off by default.
- System notifications show the service icon and name, and close after a configurable timeout.

Licensed under Apache-2.0. See [LICENSE.md](LICENSE.md).
