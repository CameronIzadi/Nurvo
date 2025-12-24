import Purchases, { PurchasesLogLevel } from 'react-native-purchases';
import PurchasesUI from 'react-native-purchases-ui';
import { REVENUECAT_API_KEY } from '../config/constants';

let configured = false;

export async function configureRevenueCat(appUserId?: string) {
  if (configured) {
    return;
  }

  if (!REVENUECAT_API_KEY) {
    console.warn('RevenueCat API key is not set.');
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
  if (!REVENUECAT_API_KEY) {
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
  if (!REVENUECAT_API_KEY) {
    throw new Error('RevenueCat API key is not set.');
  }

  await configureRevenueCat();
  return PurchasesUI.presentPaywall();
}
