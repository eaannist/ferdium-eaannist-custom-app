/**
 * Controller for routes with static responses
 */

class StaticController {
  // Enable all features
  features({ response }) {
    return response.send({
      isServiceProxyEnabled: true,
      isWorkspaceEnabled: false,
      isAnnouncementsEnabled: true,
      isSettingsWSEnabled: false,
      isMagicBarEnabled: true,
      isTodosEnabled: true,
    });
  }

  // Show announcements
  announcement({ response }) {
    return response.send({});
  }
}

module.exports = StaticController;
