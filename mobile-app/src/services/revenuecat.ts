import Purchases, { PurchasesLogLevel } from 'react-native-purchases';
import PurchasesUI from 'react-native-purchases-ui';
import { REVENUECAT_API_KEY, REVENUECAT_ENABLED } from '../config/constants';

let configured = false;
let warnedMissingKey = false;

const warnMissingKey = () => {
  if (!__DEV__ || warnedMissingKey) {
    return;
  }
  warnedMissingKey = true;
  console.warn('RevenueCat API key is not set. Paywalls are disabled in this build.');
};

export async function configureRevenueCat(appUserId?: string) {
  if (configured) {
    return;
  }

  if (!REVENUECAT_ENABLED) {
    warnMissingKey();
    return;
  }

  if (__DEV__) {
    Purchases.setLogLevel(PurchasesLogLevel.DEBUG);
  }

  Purchases.configure({
    apiKey: REVENUECAT_API_KEY,
    appUserID: appUserId,
  });

  configured = true;
}

export async function loginRevenueCat(appUserId: string) {
  if (!REVENUECAT_ENABLED) {
    warnMissingKey();
    return;
  }

  await configureRevenueCat();
  await Purchases.logIn(appUserId);
}

export async function logoutRevenueCat() {
  if (!configured) {
    return;
  }

  await Purchases.logOut();
}

export async function showRevenueCatPaywall() {
  if (!REVENUECAT_ENABLED) {
    warnMissingKey();
    return false;
  }

  await configureRevenueCat();
  await PurchasesUI.presentPaywall();
  return true;
}
