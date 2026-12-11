<p align="center">
  <img src="./branding/logo.png" alt="Ferdium" width="128"/>
</p>

# Ferdium

Personal fork of [Ferdium](https://github.com/ferdium/ferdium-app).

## Upstream

Thank you to the [Ferdium](https://github.com/ferdium/ferdium-app) contributors. Ferdium is a hard fork of [Franz](https://github.com/meetfranz/franz).

Documentation, downloads, and contribution guides live in the upstream project: [ferdium.org](https://ferdium.org) and [ferdium/ferdium-app](https://github.com/ferdium/ferdium-app).

## Changes in this fork

- Custom application icon.
- Idle services are unloaded (sleep mode). A service that is playing audio stays loaded. Sleep mode can be turned off for a single service, which then stays loaded.
- Notification checks are queued. A sleeping service asks for a check after a configurable interval. One service is read at a time, with a pause between checks.
- Workspaces are removed. Services can be placed in colored, collapsible groups in the sidebar.
- Recipe icons keep their original artwork. Hue, saturation, and tint are applied per service.
- Service dark mode, Dark Reader, `user.css`, and recipe `darkmode.css` are removed.
- Todos and Sentry are off by default.
- System notifications show the service icon and name, and close after a configurable timeout.

Licensed under Apache-2.0. See [LICENSE.md](LICENSE.md).
