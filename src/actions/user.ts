import PropTypes from 'prop-types';
import type { ActionDefinitions } from './lib/actions';

export default <ActionDefinitions>{
  login: {
    email: PropTypes.string.isRequired,
    password: PropTypes.string.isRequired,
  },
  update: {
    userData: PropTypes.object.isRequired,
  },
  resetStatus: {},
};
