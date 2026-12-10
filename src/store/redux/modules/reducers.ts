import { combineReducers } from 'redux';
import cart from './cart/reducer';
import restaurant from './restaurant/reducer';
import order from './order/reducer';
import promotions from './promotion/reducer';
import boardMovement from './boardMovement/reducer';
import branding from './branding/reducer';

const reducers = combineReducers({ cart, restaurant, order, promotions, boardMovement, branding });

export default reducers;
