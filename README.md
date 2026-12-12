<p align="center">
  <img src="./branding/logo.png" alt="Ferdium" width="128"/>
</p>

# Ferdium - eaannist custom app

This is my own fork of [Ferdium](https://github.com/ferdium/ferdium-app). It keeps the same idea, a bunch of messaging apps in one window, and then changes how the app is installed, how it sleeps, and where your data lives.

## Upstream

Thanks to the [Ferdium](https://github.com/ferdium/ferdium-app) contributors. Ferdium itself is a hard fork of [Franz](https://github.com/meetfranz/franz).

The original docs are still the right place for the shared parts: [ferdium.org](https://ferdium.org) and [ferdium/ferdium-app](https://github.com/ferdium/ferdium-app).

This fork breaks things on purpose. It is not a pull request waiting to go back upstream.

The installed app is FerdiumECA (`ferdium-eaannist-custom-app`). On Windows it keeps its own folder, `%APPDATA%\FerdiumECA`, so it can sit next to a normal Ferdium install. If you run it from source, that folder is `%APPDATA%\FerdiumDev` instead.

## Installation

Grab it from [Releases](https://github.com/eaannist/ferdium-eaannist-custom-app/releases). Each stable build is an installer and a portable zip.

If Ferdium is already on the machine, the wizard can copy that profile into the FerdiumECA folder and can uninstall Ferdium. You can also leave Ferdium installed. The two apps do not share a profile.

## Changes in this fork

These are the changes, in the order they landed.

### Services go to sleep

Upstream hibernation is gone. If you leave a service alone, it unloads after a delay you set in app settings. The default is 5 minutes. The choices are 1, 5, 10, 30 minutes, or 1 hour. Click the icon and it loads again. A service that is playing audio stays loaded. You can turn sleep mode off for a single service, and that one stays loaded.

A sleeping service shows `zZ` on its sidebar icon. While it is briefly loaded to read notifications, the mark changes to `R`. Unread counts stay on the icon: a number for direct messages, and the indirect-message dot when that badge is on and there is no direct count.

Minimizing the window, or closing it to the tray, unloads every service that is not playing audio. When you come back, only the services that were still inside the idle window are loaded again.

### Notification checks

Sleeping services that have notifications turned on are checked one at a time. You can turn the queue off in app settings. The gap between checks defaults to 2 minutes (1, 2, 5, or 10). Each check waits at most 20 seconds for the page (10, 20, 45, or 90) and then unloads the service again. The next one starts only after that pause. Opening a notification loads that service and takes it out of the queue.

### Service icons

Each service keeps the recipe `icon.svg`. Hue, saturation, and tint are a filter on that image. The recipe catalog still shows the original artwork. The same drawing is used in the sidebar, service settings, quick switch, and the sandbox list.

### Notifications

System notifications use the service icon, including hue, saturation, and tint, plus the service name. They close after a timeout you set in app settings. The default is 6 seconds.

### Service groups

Services can sit in colored, collapsible groups. You create and edit them from Settings: a name, a color, and the order they appear in. Each service can belong to one group. The sidebar draws a group header you can collapse, and the services in that group stay together under it.

### Workspaces are gone

Workspaces have been removed. The workspace switcher is gone, services are no longer split into separate lists, and nothing is kept loaded just because its workspace was marked that way. Every service lives in the one sidebar. Groups are how you organize that list.

### Todos and Sentry stay off

Todos and Sentry are off by default.

### Dark mode is gone

Service dark mode, Dark Reader, `user.css`, and recipe `darkmode.css` are gone.

### Its own name and icon

The installed app has its own icon and the name FerdiumECA, so you can tell it apart from upstream Ferdium in the taskbar and the Start menu.

### Settings

Settings open in the service column, in place of a window-sized overlay. The same pages are still there. Accent color and the progress bar stay at `#ffd000`. They are no longer settings. Primary buttons on that yellow use black text.

### Menu bar

On Windows the menu bar stays above the sidebar and the service views. Opening a menu dims the rest of the window and draws the menu on top. Service webviews hide for that moment so they cannot cover the menu.

The service list is always vertical. "Use horizontal style" is no longer a setting.

### A local profile

The first time you open the app, you get two choices: import a Ferdium profile that is already on this computer, or start from scratch. After that the app just opens, with no login form.

### Cloud accounts are gone

Login, signup, account, team, and logout are gone. The app talks to a small server on your machine. Community recipes still come from Ferdium. That catalog is the one remaining link to upstream.

### Importing a Ferdium profile

You can import on first launch, or later from Settings, under User data.

You pick which services to bring over. For each import you choose services and their settings, or services, settings, and the saved browser sessions. From User data you also choose whether to add those services next to the ones you already have, or to replace them.

App settings come along too, including sidebar groups, from `settings.json`. The imported profile stays local. Ferdium's own folder is only read. It is not modified.

### Delete all local data

User data is also where you wipe this app's profile. "Delete all local data forever" removes the FerdiumECA data, restarts the app, and drops you back on the first-run screen. The original Ferdium folder stays where it is.

### Your own settings, marked `eca-`

Settings this fork adds are stored with an `eca-` prefix, both in `settings.json` and in each service in the local database. That covers icon color, sidebar groups, sleep mode, and the notification check timings. Ferdium's own keys stay as they are.

If you already had those values without the prefix, the app still reads them and rewrites them with `eca-` the next time it saves. An import does the same, so groups and icon colors from an older profile show up here.

## License

Licensed under Apache-2.0. See [LICENSE.md](LICENSE.md).
