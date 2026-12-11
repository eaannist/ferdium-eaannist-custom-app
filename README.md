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

### Application icon

The installed app uses its own icon and the name FerdiumECA, so it can sit next to upstream Ferdium.

### Service icons

Each service keeps the recipe `icon.svg`. Hue, saturation, and tint are a filter on that image, and one or two letters can be drawn on top. The recipe catalog still shows the original artwork. The same drawing is used in the sidebar, service settings, quick switch, and sandbox list.

### Sleep mode

Upstream hibernation is gone. A service that stays unused is unloaded after a delay set in app settings (default 5 minutes; 1, 5, 10, 30 minutes, or 1 hour). Clicking its icon loads it again. A service that is playing audio stays loaded. Sleep mode can be turned off on a single service, which then stays loaded.

On the sidebar icon, a sleeping service shows a `zZ` mark. While that service is briefly loaded to read notifications, the mark becomes `R`. Unread counts stay on the icon: a number for direct messages, and the indirect-message dot when that badge is enabled and there is no direct count.

Minimizing the window, or closing it to the tray, unloads every service that is not playing audio. On restore, only services that were still inside the idle window are loaded again.

### Notification checks

Sleeping services with notifications enabled are checked one at a time. App settings control the queue: it can be turned off, the interval defaults to 2 minutes (1, 2, 5, or 10), and each check waits at most 20 seconds for the page (10, 20, 45, or 90) before the service is unloaded again. The next service starts only after that pause. Opening a notification loads that service and takes it out of the queue.

### Sidebar

Workspaces are removed. Services can be placed in colored, collapsible groups in the sidebar. The horizontal sidebar layout is removed; the service list is always vertical. "Use horizontal style" is no longer a setting.

### Settings

Settings open in the service column, not as a window-sized overlay. The same pages stay available. Accent color and the progress bar are fixed at `#ffd000` and are not settings. Primary buttons on that yellow use black text.

### Menu bar

On Windows the menu bar stays above the sidebar and the service views. Opening a menu dims the rest of the window and draws the menu on top. Service webviews are hidden for that moment so they cannot cover the menu.

### Removed options

Service dark mode, Dark Reader, `user.css`, and recipe `darkmode.css` are removed. Todos and Sentry are off by default.

### Notifications

System notifications use the service icon (including hue, saturation, tint, and letters) and the service name. They close after a timeout set in app settings (default 6 seconds).

Licensed under Apache-2.0. See [LICENSE.md](LICENSE.md).
