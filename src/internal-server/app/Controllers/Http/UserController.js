/* eslint-disable no-await-in-loop, unicorn/no-await-expression-member */
const User = use('App/Models/User');
const Service = use('App/Models/Service');
const { validateAll } = use('Validator');

const { v4: uuid } = require('uuid');
const { DEFAULT_APP_SETTINGS } = require('../../../../config');
const {
  persistEcaServiceSettings,
} = require('../../../../electron/ecaSettings');
const { convertToJSON } = require('../../../../jsUtils');

const LOGIN_SUCCESS_TOKEN =
  'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJpc3MiOiJGZXJkaSBJbnRlcm5hbCBTZXJ2ZXIiLCJpYXQiOjE1NzEwNDAyMTUsImV4cCI6MjUzMzk1NDE3ODQ0LCJhdWQiOiJnZXRmZXJkaS5jb20iLCJzdWIiOiJmZXJkaUBsb2NhbGhvc3QiLCJ1c2VySWQiOiIxIn0.9_TWFGp6HROv8Yg82Rt6i1-95jqWym40a-HmgrdMC6M';

const DEFAULT_USER_DATA = {
  accountType: 'individual',
  beta: false,
  email: '',
  emailValidated: true,
  features: {},
  firstname: 'Ferdium',
  id: '82c1cf9d-ab58-4da2-b55e-aaa41d2142d8',
  isSubscriptionOwner: true,
  lastname: 'Application',
  locale: DEFAULT_APP_SETTINGS.fallbackLocale,
};

class UserController {
  // Login using an existing user
  async login({ request, response }) {
    if (!request.header('Authorization')) {
      return response.status(401).send({
        message: 'Please provide authorization',
        status: 401,
      });
    }

    return response.send({
      message: 'Successfully logged in',
      token: LOGIN_SUCCESS_TOKEN,
    });
  }

  // Return information about the current user
  async me({ response }) {
    const user = await User.find(1);

    const settings = convertToJSON(user.settings);

    return response.send({
      ...DEFAULT_USER_DATA,
      ...settings,
    });
  }

  async updateMe({ request, response }) {
    const user = await User.find(1);

    const settings = convertToJSON(user.settings || {});

    const newSettings = {
      ...settings,
      ...request.all(),
    };

    user.settings = JSON.stringify(newSettings);
    await user.save();

    return response.send({
      data: {
        ...DEFAULT_USER_DATA,
        ...newSettings,
      },
      status: ['data-updated'],
    });
  }

  // Account import/export
  async export({ response }) {
    const allServices = await Service.all();
    const services = allServices.toJSON();
    const exportData = {
      username: 'Ferdium',
      mail: 'internal@ferdium.org',
      services,
      workspaces: [],
    };

    return response
      .header('Content-Type', 'application/force-download')
      .header('Content-disposition', 'attachment; filename=export.ferdium-data')
      .send(exportData);
  }

  async importFerdium({ request, response }) {
    const validation = await validateAll(request.all(), {
      file: 'required',
    });
    if (validation.fails()) {
      return response.send(validation.messages());
    }

    let file;
    try {
      file = JSON.parse(request.input('file'));
    } catch (error) {
      // eslint-disable-next-line no-console
      console.log(error);
      return response.send(
        'Could not import: Invalid file, could not read file',
      );
    }

    if (!file || !file.services) {
      return response.send('Could not import: Invalid file (2)');
    }

    const serviceIdTranslation = {};

    // Import services
    try {
      for (const service of file.services) {
        await this._createAndCacheService(service, serviceIdTranslation);
      }
    } catch (error) {
      const errorMessage = `Could not import your services into our system.\nError: ${error}`;
      return response.send(errorMessage);
    }

    return response.send('Your account has been imported.');
  }

  async _createAndCacheService(service, serviceIdTranslation) {
    // Get new, unused uuid
    let newServiceId;
    do {
      newServiceId = uuid();
    } while (
      (await Service.query().where('serviceId', newServiceId).fetch()).rows
        .length > 0
    );

    // store the old serviceId as the key for future lookup
    // eslint-disable-next-line no-param-reassign
    serviceIdTranslation[service.serviceId] = newServiceId;

    if (service.settings) {
      // eslint-disable-next-line no-param-reassign
      service.settings = convertToJSON(service.settings);
    }

    await Service.create({
      serviceId: newServiceId,
      name: service.name,
      recipeId: service.recipeId,
      settings: JSON.stringify(
        persistEcaServiceSettings(service.settings || {}),
      ),
    });
  }
}

module.exports = UserController;
